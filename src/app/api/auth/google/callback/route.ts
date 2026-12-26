import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { generateToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const baseUrl = process.env.NEXTAUTH_URL || 'https://partsfinda.com';

  if (error || !code) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=google_auth_failed`);
  }

  try {
    // 1. Exchange code for access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('Token exchange failed:', tokenData);
      throw new Error('No access token');
    }

    // 2. Get user info
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const googleUser = await userRes.json();
    const { email, name, picture, id: googleId } = googleUser;

    if (!email) {
      throw new Error('No email from Google');
    }

    // 3. Check existing user
    const userResult = await query(
      `SELECT id, email, name, role, email_verified, verified_status, google_id
       FROM users WHERE email = $1`,
      [email.toLowerCase()]
    );

    let user;

    if (userResult.rows.length === 0) {
      // New user — create as buyer
      const insertResult = await query(
        `INSERT INTO users (email, name, role, email_verified, google_id, profile_picture, verified_status)
         VALUES ($1, $2, 'buyer', true, $3, $4, 'approved')
         RETURNING id, email, name, role, email_verified, verified_status`,
        [email.toLowerCase(), name || email.split('@')[0], googleId, picture || null]
      );
      user = insertResult.rows[0];
      console.log('✅ New Google user created:', user.email);
    } else {
      user = userResult.rows[0];
      // Update google_id/picture if missing
      if (!user.google_id) {
        await query(
          `UPDATE users SET google_id = $1, profile_picture = $2 WHERE id = $3`,
          [googleId, picture || null, user.id]
        );
      }
      // Check if email was verified
      if (!user.email_verified) {
        await query(`UPDATE users SET email_verified = true WHERE id = $1`, [user.id]);
      }
      console.log('✅ Existing user logged in via Google:', user.email);
    }

    // 4. Generate JWT
    const tokenPayload = {
      userId: String(user.id),
      email: user.email,
      name: String(user.name),
      role: user.role,
    };
    const authToken = generateToken(tokenPayload);

    // 5. Build authData for localStorage (same as your login flow)
    const authData = {
      token: authToken,
      role: user.role,
      name: user.name,
      email: user.email,
      userId: user.id,
      email_verified: user.email_verified,
      verified_status: user.verified_status,
    };

    // 6. Redirect to success page with authData in query (base64)
    const encoded = Buffer.from(JSON.stringify(authData)).toString('base64url');
    const redirectTo = user.role === 'seller' ? '/seller/dashboard' :
                       user.role === 'admin' ? '/admin/dashboard' : '/my-requests';

    return NextResponse.redirect(
      `${baseUrl}/auth/google-success?data=${encoded}&to=${redirectTo}`
    );

  } catch (err: any) {
    console.error('Google OAuth error:', err);
    return NextResponse.redirect(`${baseUrl}/auth/login?error=google_auth_failed`);
  }
}