import { env } from "../config/env.js";

export const sendVerificationEmail = async (email, token, name) => {
  // In production, integrate with email service (SendGrid, Mailgun, etc.)
  // For now, log to console
  const verificationUrl = `${env.FRONTEND_URL}/verifikasi?token=${token}&type=email`;
  
  console.log(`=== EMAIL VERIFIKASI ===`);
  console.log(`To: ${email}`);
  console.log(`Subject: Verifikasi Email - Homemade Opal`);
  console.log(`Halo ${name},`);
  console.log(`Klik tautan berikut untuk memverifikasi email Anda:`);
  console.log(`${verificationUrl}`);
  console.log(`Token: ${token}`);
  console.log(`========================`);
  
  // TODO: Implement actual email sending
  // await emailService.send({
  //   to: email,
  //   subject: "Verifikasi Email - Homemade Opal",
  //   html: `...`
  // });
  
  return true;
};

export const sendVerificationSMS = async (phone, token) => {
  // In production, integrate with SMS provider (Twilio, Midtrans, etc.)
  // For now, log to console
  console.log(`=== SMS VERIFIKASI ===`);
  console.log(`To: ${phone}`);
  console.log(`Kode verifikasi Homemade Opal: ${token}`);
  console.log(`========================`);
  
  // TODO: Implement actual SMS sending
  // await smsService.send({
  //   to: phone,
  //   message: `Kode verifikasi Homemade Opal: ${token}`
  // });
  
  return true;
};

export const sendOrderConfirmation = async (customer, order) => {
  console.log(`=== KONFIRMASI PESANAN ===`);
  console.log(`To: ${customer.whatsapp} / ${customer.email}`);
  console.log(`Pesanan ${order.order_code} berhasil dibuat`);
  console.log(`========================`);
  return true;
};

export const sendPaymentConfirmation = async (customer, order, payment) => {
  console.log(`=== KONFIRMASI PEMBAYARAN ===`);
  console.log(`To: ${customer.whatsapp} / ${customer.email}`);
  console.log(`Pembayaran untuk pesanan ${order.order_code} berhasil diverifikasi`);
  console.log(`========================`);
  return true;
};