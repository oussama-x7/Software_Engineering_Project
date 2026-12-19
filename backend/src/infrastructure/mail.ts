import nodemailer from 'nodemailer'
import { env } from '../config/env'
import { logger } from '../common/logger'

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    })
  : null

export const mailEnabled = !!transporter

/** Returns true when handed to the SMTP server. Without SMTP config, mail is only logged (dev). */
export async function sendMail(msg: { to: string; subject: string; text: string }): Promise<boolean> {
  if (!transporter) {
    logger.info({ to: msg.to, subject: msg.subject }, 'mail skipped: SMTP not configured')
    return false
  }
  await transporter.sendMail({ from: env.SMTP_FROM, ...msg })
  return true
}
