// Immutable owner-authored replies. The recipient always comes from the enquiry.
export function replyPayload(messageId,recipient,subject,body){
  subject=subject.trim();body=body.trim();
  if(!/^[a-f0-9]{32}$/.test(messageId)||!/^\S+@\S+\.\S+$/.test(recipient)||recipient.length>254||!subject||subject.length>160||/[\r\n\x00-\x1f\x7f]/.test(subject)||!body||body.length>5000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(body))throw Error('invalid-reply');
  return {schemaVersion:1,messageId,recipient,subject,body,status:'queued'};
}
export const replyStatus=value=>({queued:'Queued for email. Delivery is not confirmed yet.',processing:'Sending; do not submit again.',accepted:'Accepted by the email provider. Inbox delivery is not confirmed.',held:'Sending could not be confirmed. Needs review; do not resend automatically.'}[value]||'Status unavailable.');
