const { readFileSync } = require("node:fs");

function accessEmail(origin, token, reset) {
  const link = new URL("/#finish/" + token + (reset ? "/reset" : ""), origin)
    .href;
  const subject = reset
    ? "Reset your DevPath password"
    : "Confirm your DevPath email";
  const intro = reset
    ? "We received a request to reset your password. Choose a new one to get back to your saved roadmaps and checkpoints."
    : "Confirm your email and choose a password to start saving your progress across all your devices.";
  const title = reset ? "Reset your password" : "Welcome to DevPath";
  const action = reset ? "Reset password" : "Confirm email";
  const caution = reset
    ? "If you didn’t request a reset, you can ignore this email. Your password will stay the same."
    : "If you didn’t ask to join DevPath, you can ignore this email. No account will be created.";
  // Embed the artwork so the client can show it without fetching a remote image.
  const cid = "guide." + require("node:crypto").randomUUID() + "@devpath";
  return {
    subject,
    text: [
      subject,
      intro,
      action + "\n" + link,
      "Use this link once within 15 minutes. Keep it private.",
      caution,
      "DevPath",
    ].join("\n\n"),
    attachments: [
      {
        filename: "devpath.jpg",
        content: readFileSync(__dirname + "/public/access-header.jpg"),
        contentType: "image/jpeg",
        contentDisposition: "inline",
        cid,
      },
    ],
    html: `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark"><title>${subject}</title>
<style>@media only screen and (max-width:480px){.outer{padding:18px 10px!important}.inner{padding:26px 21px!important}h1{font-size:26px!important;line-height:32px!important}}</style>
</head>
<body style="margin:0;padding:0;background:#090912;color:#f7f6ff;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${action} within 15 minutes. This private link works once.</div>
<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#090912">
<tr><td class="outer" align="center" style="padding:42px 12px">
<!--[if mso]><table role="presentation" width="560"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#141425" style="width:100%;max-width:560px;border:1px solid #332f50;border-radius:22px;overflow:hidden">
<tr><td bgcolor="#241853" style="border-radius:21px 21px 0 0"><img src="cid:${cid}" width="560" alt="DevPath" style="width:100%;max-width:560px;height:auto;border:0;border-radius:21px 21px 0 0;display:block;color:#ffffff;font-size:26px;font-weight:bold"></td></tr>
<tr><td class="inner" style="padding:35px 38px 30px;font-family:Arial,Helvetica,sans-serif">
<h1 style="font-size:30px;line-height:38px;letter-spacing:-1px;color:#faf9ff;font-weight:bold;margin:0 0 12px">${title}<span style="color:#a98aff">.</span></h1>
<p style="font-size:16px;line-height:25px;color:#cecee3;margin:0 0 26px">${intro}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="center" bgcolor="#6442d9" style="border-radius:12px;background-image:linear-gradient(110deg,#5449ea,#8038df);mso-padding-alt:17px 20px">
<a href="${link}" style="display:block;text-decoration:none;text-align:center;color:#ffffff;font-size:16px;font-weight:bold;line-height:20px;padding:17px 20px;border-radius:12px">${action}&nbsp;&nbsp; &#8594;</a>
</td></tr></table>
<p style="font-size:13px;line-height:20px;text-align:center;color:#bbb5db;margin:14px 0 26px">One-time link &nbsp;&#183;&nbsp; Expires in 15 minutes</p>
<p style="border-top:1px solid #34314c;padding-top:21px;font-size:14px;line-height:22px;color:#adaac7;margin:0">${caution}</p>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
<p style="font:13px/21px Arial,Helvetica,sans-serif;color:#a39fbd;margin:20px 0 0">DevPath &nbsp;&#183;&nbsp; Keep this email private.</p>
</td></tr></table>
</body></html>`,
  };
}
module.exports = { accessEmail };
