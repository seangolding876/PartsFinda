export async function verifyCaptcha(token?: string): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!token || !secret) {
    console.log('Captcha skip:', { hasToken: !!token, hasSecret: !!secret });
    return false;
  }

  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = await res.json();
    console.log('Captcha result:', data);

    if (data.success !== true) return false;
    if (typeof data.score === 'number' && data.score < 0.5) return false;
    if (data.action && data.action !== 'contact') return false;
    return true;
  } catch (error) {
    console.error('Captcha verify error:', error);
    return false;
  }
}