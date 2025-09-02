import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { withRateLimit } from '@/lib/rate-limiter'

// Initialize Resend lazily to avoid build-time errors
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new Error('RESEND_API_KEY environment variable is not set')
  }
  return new Resend(apiKey)
}

interface ContactFormData {
  name: string
  email: string
  reason: string
  message: string
}

async function handleContactForm(request: NextRequest) {
  try {
    // Check if Resend is configured
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: 'Email service is not configured' },
        { status: 503 }
      )
    }

    const body: ContactFormData = await request.json()
    const { name, email, reason, message } = body

    // Validate required fields
    if (!name || !email || !reason || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // SECURITY ENHANCEMENT: Input validation and sanitization
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      )
    }

    // Length validation
    if (name.length > 100 || email.length > 254 || reason.length > 100 || message.length > 2000) {
      return NextResponse.json(
        { error: 'Input too long. Please keep fields within reasonable limits.' },
        { status: 400 }
      )
    }

    // Basic XSS prevention
    const sanitize = (input: string) => input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    
    const sanitizedData = {
      name: sanitize(name.trim()),
      email: email.toLowerCase().trim(),
      reason: sanitize(reason.trim()),
      message: sanitize(message.trim())
    }

    // Validate sanitized message length
    if (sanitizedData.message.length < 10) {
      return NextResponse.json(
        { error: 'Message must be at least 10 characters long' },
        { status: 400 }
      )
    }

    // Create email content using sanitized data
    const emailSubject = `Contact Form: ${sanitizedData.reason} - ${sanitizedData.name}`
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333; border-bottom: 2px solid #0066cc; padding-bottom: 10px;">
          New Contact Form Submission
        </h2>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #0066cc;">Contact Details</h3>
          <p><strong>Name:</strong> ${sanitizedData.name}</p>
          <p><strong>Email:</strong> <a href="mailto:${sanitizedData.email}">${sanitizedData.email}</a></p>
          <p><strong>Reason:</strong> ${sanitizedData.reason}</p>
          <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
        </div>

        <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h3 style="margin-top: 0; color: #333;">Message</h3>
          <div style="white-space: pre-wrap; line-height: 1.6;">${sanitizedData.message}</div>
        </div>

        <div style="margin-top: 20px; padding: 15px; background-color: #e8f4fd; border-radius: 8px;">
          <p style="margin: 0; font-size: 14px; color: #666;">
            This email was sent from the utopai.blog contact form. 
            Reply directly to this email to respond to ${name}.
          </p>
        </div>
      </div>
    `

    const emailText = `
      New Contact Form Submission
      
      Name: ${name}
      Email: ${email}
      Reason: ${reason}
      Submitted: ${new Date().toLocaleString()}
      
      Message:
      ${message}
      
      ---
      This email was sent from the utopai.blog contact form.
      Reply directly to this email to respond to ${name}.
    `

    // Initialize Resend client
    const resend = getResendClient()

    // Send email to admin
    const { data: emailResult, error: emailError } = await resend.emails.send({
      from: 'utopai.blog Contact Form <noreply@utopai.blog>',
      to: [process.env.ADMIN_EMAIL || 'utopaiblog@gmail.com'],
      replyTo: email, // Allow direct reply to user
      subject: emailSubject,
      html: emailHtml,
      text: emailText,
    })

    if (emailError) {
      console.error('Resend email error:', emailError)
      return NextResponse.json(
        { error: 'Failed to send email. Please try again later.' },
        { status: 500 }
      )
    }

    // Send confirmation email to user
    const confirmationHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0066cc;">Thank you for contacting utopai.blog!</h2>
        
        <p>Hi ${name},</p>
        
        <p>We've received your message and will get back to you as soon as possible. Here's a copy of what you sent:</p>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Reason:</strong> ${reason}</p>
          <p><strong>Message:</strong></p>
          <div style="white-space: pre-wrap; line-height: 1.6; margin-top: 10px;">${message}</div>
        </div>
        
        <p>Best regards,<br>The utopai.blog Team</p>
        
        <div style="margin-top: 30px; padding: 15px; background-color: #e8f4fd; border-radius: 8px; font-size: 14px; color: #666;">
          <p style="margin: 0;">
            This is an automated confirmation email. If you didn't submit this form, please ignore this message.
          </p>
        </div>
      </div>
    `

    // Send confirmation (don't fail the request if this fails)
    try {
      await resend.emails.send({
        from: 'utopai.blog <noreply@utopai.blog>',
        to: [email],
        subject: 'Thank you for contacting utopai.blog',
        html: confirmationHtml,
        text: `Hi ${name},\n\nWe've received your message about "${reason}" and will get back to you as soon as possible.\n\nBest regards,\nThe utopai.blog Team`
      })
    } catch (confirmationError) {
      console.error('Failed to send confirmation email:', confirmationError)
      // Don't fail the request if confirmation email fails
    }

    return NextResponse.json({
      success: true,
      message: 'Your message has been sent successfully! We\'ll get back to you soon.',
      emailId: emailResult?.id
    })

  } catch (error) {
    console.error('Contact form error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Export POST handler with rate limiting (5 submissions per 10 minutes)
export const POST = withRateLimit('form')(handleContactForm)