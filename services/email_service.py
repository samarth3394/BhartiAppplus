"""Real SMTP / Resend email delivery helper for team invites and password resets."""

from __future__ import annotations

import os
import smtplib
from email.message import EmailMessage
from typing import Any

import requests


def send_email(to_email: str, subject: str, html_body: str, text_body: str = "") -> dict[str, Any]:
    """Send an email via Resend API or SMTP based on environment configuration."""
    resend_key = os.getenv("RESEND_API_KEY")
    sender = os.getenv("EMAIL_FROM") or os.getenv("SMTP_FROM") or "BREXAL <noreply@brexal.app>"

    if resend_key:
        try:
            res = requests.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {resend_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": sender,
                    "to": [to_email],
                    "subject": subject,
                    "html": html_body,
                    "text": text_body or subject,
                },
                timeout=10,
            )
            if res.ok:
                return {"sent": True, "provider": "resend"}
            return {"sent": False, "provider": "resend", "error": f"HTTP {res.status_code}"}
        except Exception as exc:
            return {"sent": False, "provider": "resend", "error": str(exc)}

    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")

    if smtp_host and smtp_user and smtp_pass:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = sender
            msg["To"] = to_email
            msg.set_content(text_body or subject)
            msg.add_alternative(html_body, subtype="html")

            with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.send_message(msg)
            return {"sent": True, "provider": "smtp"}
        except Exception as exc:
            return {"sent": False, "provider": "smtp", "error": str(exc)}

    return {
        "sent": False,
        "provider": "none",
        "error": "Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS in .env to deliver emails.",
    }
