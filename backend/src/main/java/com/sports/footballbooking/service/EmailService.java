package com.sports.footballbooking.service;

import com.sports.footballbooking.dto.ManagerAccountRequest;
import com.sports.footballbooking.dto.ManagerRequestResponse;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import jakarta.ws.rs.InternalServerErrorException;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.util.Optional;
import java.util.Properties;
import java.util.logging.Level;
import java.util.logging.Logger;

@ApplicationScoped
public class EmailService {

    private static final Logger LOG = Logger.getLogger(EmailService.class.getName());
    private static final String DEFAULT_ADMIN_EMAIL = "reservationdufoot@gmail.com";

    @Inject
    @ConfigProperty(name = "admin.email")
    private Optional<String> adminEmailConfig;

    @Inject
    @ConfigProperty(name = "smtp.host")
    private Optional<String> smtpHostConfig;

    @Inject
    @ConfigProperty(name = "smtp.port")
    private Optional<String> smtpPortConfig;

    @Inject
    @ConfigProperty(name = "smtp.user")
    private Optional<String> smtpUserConfig;

    @Inject
    @ConfigProperty(name = "smtp.password")
    private Optional<String> smtpPasswordConfig;

    @Inject
    @ConfigProperty(name = "smtp.from")
    private Optional<String> smtpFromConfig;

    public ManagerRequestResponse sendManagerAccountRequest(ManagerAccountRequest req) {
        String adminEmail = resolveConfig(adminEmailConfig, "ADMIN_EMAIL", "admin.email", DEFAULT_ADMIN_EMAIL);
        String smtpHost = resolveConfig(smtpHostConfig, "SMTP_HOST", "smtp.host", null);
        String smtpPort = resolveConfig(smtpPortConfig, "SMTP_PORT", "smtp.port", "587");
        String smtpUser = resolveConfig(smtpUserConfig, "SMTP_USER", "smtp.user", null);
        String smtpPassword = resolveConfig(smtpPasswordConfig, "SMTP_PASSWORD", "smtp.password", null);
        String smtpFrom = resolveConfig(smtpFromConfig, "SMTP_FROM", "smtp.from",
                smtpUser != null && !smtpUser.isBlank() ? smtpUser : DEFAULT_ADMIN_EMAIL);

        String requesterEmail = req.email().trim().toLowerCase();
        String subject = "[FootBook] Demande de création de compte Gérant - " + requesterEmail;
        String body = buildRequestBody(req, requesterEmail);

        if (smtpHost == null || smtpHost.isBlank()) {
            LOG.log(Level.WARNING,
                    "SMTP_HOST non configuré. Demande gérant enregistrée dans les logs uniquement -> admin={0}, requester={1}\n{2}",
                    new Object[]{adminEmail, requesterEmail, body});
            return new ManagerRequestResponse(
                    "Votre demande a été enregistrée pour l'administrateur (" + adminEmail + ").",
                    false,
                    adminEmail
            );
        }

        Properties props = new Properties();
        props.put("mail.smtp.host", smtpHost);
        props.put("mail.smtp.port", smtpPort);
        props.put("mail.smtp.starttls.enable", "true");
        boolean hasAuth = smtpUser != null && !smtpUser.isBlank() && smtpPassword != null && !smtpPassword.isBlank();
        props.put("mail.smtp.auth", String.valueOf(hasAuth));

        Session session = hasAuth
                ? Session.getInstance(props, new Authenticator() {
                    @Override
                    protected PasswordAuthentication getPasswordAuthentication() {
                        return new PasswordAuthentication(smtpUser, smtpPassword);
                    }
                })
                : Session.getInstance(props);

        try {
            MimeMessage msg = new MimeMessage(session);
            msg.setFrom(new InternetAddress(smtpFrom));
            msg.setRecipients(Message.RecipientType.TO, InternetAddress.parse(adminEmail));
            msg.setReplyTo(InternetAddress.parse(requesterEmail));
            msg.setSubject(subject, "UTF-8");
            msg.setText(body, "UTF-8");

            Transport.send(msg);
            LOG.log(Level.INFO, "Email de demande de compte gérant envoyé à {0} pour {1}",
                    new Object[]{adminEmail, requesterEmail});
            return new ManagerRequestResponse(
                    "Votre demande a été envoyée par email à l'administrateur (" + adminEmail + ").",
                    true,
                    adminEmail
            );
        } catch (MessagingException e) {
            LOG.log(Level.SEVERE, "Erreur lors de l'envoi de l'email SMTP vers " + adminEmail, e);
            throw new InternalServerErrorException("Impossible d'envoyer l'email pour le moment. Veuillez réessayer plus tard.");
        }
    }

    private String buildRequestBody(ManagerAccountRequest req, String requesterEmail) {
        StringBuilder sb = new StringBuilder();
        sb.append("Bonjour,\n\n");
        sb.append("Un nouvel utilisateur souhaite obtenir un compte Gérant de terrain sur FootBook.\n\n");
        sb.append("Informations du demandeur :\n");
        sb.append("- Email : ").append(requesterEmail).append("\n");
        if (req.fullName() != null && !req.fullName().isBlank()) {
            sb.append("- Nom complet : ").append(req.fullName().trim()).append("\n");
        }
        if (req.phone() != null && !req.phone().isBlank()) {
            sb.append("- Téléphone : ").append(req.phone().trim()).append("\n");
        }
        if (req.complexName() != null && !req.complexName().isBlank()) {
            sb.append("- Complexe / Terrain : ").append(req.complexName().trim()).append("\n");
        }
        if (req.message() != null && !req.message().isBlank()) {
            sb.append("- Message :\n").append(req.message().trim()).append("\n");
        }
        sb.append("\nConnectez-vous à l'espace Admin FootBook pour créer ce compte gérant.\n");
        return sb.toString();
    }

    private String resolveConfig(Optional<String> mpConfig, String envName, String propName, String defaultValue) {
        if (mpConfig != null && mpConfig.isPresent() && !mpConfig.get().isBlank()) {
            return mpConfig.get().trim();
        }
        String envVal = System.getenv(envName);
        if (envVal != null && !envVal.isBlank()) {
            return envVal.trim();
        }
        String sysProp = System.getProperty(propName);
        if (sysProp != null && !sysProp.isBlank()) {
            return sysProp.trim();
        }
        return defaultValue;
    }
}
