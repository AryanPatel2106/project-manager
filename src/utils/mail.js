import Mailgen from "mailgen";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import dotenv from "dotenv";

dotenv.config();

function getSesClient() {
    return new SESClient({
        region: process.env.AWS_REGION,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
    });
}

const sendEmail = async (options) => {
    const mailGenerator = new Mailgen({
        theme: "default",
        product: {
            name: "projectManager",
            link: process.env.CLIENT_URL || "https://projectmanager.page",
        },
    });

    const fromEmail = process.env.SES_FROM_EMAIL || "noreply@projectmanager.page";

    const emailTextual = mailGenerator.generatePlaintext(options.mailgenContent);
    const emailHtml = mailGenerator.generate(options.mailgenContent);
    const command = new SendEmailCommand({
        Source: fromEmail,
        Destination: {
            ToAddresses: [options.email],
        },
        Message: {
            Subject: {
                Data: options.subject,
            },
            Body: {
                Text: {
                    Data: emailTextual,
                },
                Html: {
                    Data: emailHtml,
                },
            },
        },
    });

    try {
        const sesClient = getSesClient();
        await sesClient.send(command);
        console.log(`Email sent successfully to ${options.email}`);
    } catch (error) {
        console.error("Email service failed:", {
            name: error.name,
            message: error.message,
            region: process.env.AWS_REGION,
            fromEmail,
            toEmail: options.email,
        });

        if (error.name === "MessageRejected") {
            console.error(
                "SES rejected the email. If your SES account is in sandbox mode, " +
                "recipient addresses must also be verified in the SES console."
            );
        }

        throw error;
    }
};

const emailVerificationMailgenContent = (username, otp) => {
    return {
        body: {
            name: username,
            intro: `Your verification code is: ${otp}`,
            outro: "This OTP expires in 5 minutes. If you didn't request this code, please ignore this email.",
        },
    };
};

const forgotPasswordMailgenContent = (username, passwordResetUrl) => {
    return {
        body: {
            name: username,
            intro: "We got a request to reset the password of your account.",
            action: {
                instructions:
                    "To reset your password click on the following button or link",
                button: {
                    color: "#22BC66",
                    text: "Reset Password",
                    link: passwordResetUrl,
                },
            },
            outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
        },
    };
};

const notifyNewMemberMailgenContent = (username, projectName, role) => {
    return {
        body: {
            name: username,
            intro: `You have been added as a ${role} to the project "${projectName}".`,
            outro: "You can now access the project and collaborate with the team. If you have any questions, feel free to reach out.",
        },
    };
}

const notifyMemberRemovedMailgenContent = (username, projectName) => {
    return {
        body: {
            name: username,
            intro: `You have been removed from the project "${projectName}".`,
            outro: "If you believe this was a mistake or have any questions, please contact the project administrator.",
        },
    };
}

const notifyMemberRoleUpdatedMailgenContent = (username, projectName, newRole) => {
    return {
        body: {
            name: username,
            intro: `Your role in the project "${projectName}" has been updated to "${newRole}".`,
            outro: "You can now access the project with your new permissions. If you have any questions, feel free to reach out.",
        },
    };
}



export { sendEmail, emailVerificationMailgenContent, forgotPasswordMailgenContent, notifyNewMemberMailgenContent, notifyMemberRemovedMailgenContent, notifyMemberRoleUpdatedMailgenContent };