import "dotenv/config";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

async function testEmail() {
    try {
        await transporter.verify();

        console.log("SMTP connection successful!");

        const info = await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: process.env.SMTP_USER,
            subject: "ConnectSphere AI - Test Email",
            text: "Your email service is working successfully!"
        });

        console.log("Email sent successfully!");
        console.log(info.messageId);

    } catch (error) {
        console.error("Email Error:", error.message);
    }
}

testEmail();