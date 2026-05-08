/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <Html lang="ar" dir="rtl">
    <Head />
    <Preview>تم دعوتك للانضمام إلى فريق وميض</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>مرحباً بك في فريق وميض ✨</Heading>
        <Text style={text}>
          تم دعوتك للانضمام إلى فريق{' '}
          <Link href={siteUrl} style={link}>
            <strong>وميض</strong>
          </Link>
          . اضغط على الزر بالأسفل لتفعيل حسابك وضبط كلمة المرور والبدء في العمل.
        </Text>
        <Button style={button} href={confirmationUrl}>
          قبول الدعوة وتفعيل الحساب
        </Button>
        <Text style={smallText}>
          أو انسخ هذا الرابط في المتصفح:
          <br />
          <Link href={confirmationUrl} style={link}>{confirmationUrl}</Link>
        </Text>
        <Text style={footer}>
          إذا لم تكن تتوقع هذه الدعوة، يمكنك تجاهل هذه الرسالة بأمان.
          <br />
          فريق وميض — {siteName}
        </Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#ffffff', fontFamily: '"Segoe UI", Tahoma, Arial, sans-serif' }
const container = { padding: '32px 28px', maxWidth: '560px' }
const h1 = {
  fontSize: '24px',
  fontWeight: 'bold' as const,
  color: 'hsl(270, 45%, 12%)',
  margin: '0 0 20px',
}
const text = {
  fontSize: '15px',
  color: 'hsl(270, 12%, 35%)',
  lineHeight: '1.7',
  margin: '0 0 28px',
}
const smallText = {
  fontSize: '12px',
  color: 'hsl(270, 12%, 45%)',
  lineHeight: '1.6',
  margin: '24px 0',
  wordBreak: 'break-all' as const,
}
const link = { color: 'hsl(270, 55%, 14%)', textDecoration: 'underline' }
const button = {
  backgroundColor: 'hsl(270, 55%, 14%)',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 'bold' as const,
  borderRadius: '14px',
  padding: '14px 28px',
  textDecoration: 'none',
  display: 'inline-block',
}
const footer = { fontSize: '12px', color: '#999999', margin: '32px 0 0', lineHeight: '1.6' }
