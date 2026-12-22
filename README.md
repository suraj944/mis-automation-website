# DataPilot

Website for **DataPilot**: data and reporting automation, inventory automation, CRM for calling teams and WhatsApp lead follow-up.

- **Founder:** Suraj Singh, Senior Data Analyst, Thane, Maharashtra, India
- **WhatsApp / Call:** +91 74338 66286
- **Email:** surajsingh511921@gmail.com

## Pages
- `index.html`: home page (services, demo, work, pricing, FAQ, founder, contact form)
- `report-automation.html`, `inventory-management-automation.html`, `crm-for-calling-teams.html`, `whatsapp-lead-follow-up.html`: service pages
- `privacy-policy.html`, `sitemap.xml`

## Save website leads to a Google Sheet
1. Create a Google Sheet called "DataPilot Leads".
2. Extensions → Apps Script. Paste the code from `apps-script/leads.gs`.
3. Deploy → New deployment → Web app. Execute as **Me**, access **Anyone**. Copy the URL.
4. In `index.html`, set `const LEADS_URL='YOUR_URL';`
Until then, the form opens WhatsApp with the visitor's message.

## Add testimonials and screenshots
In `index.html`, fill the `testimonials` and `screenshots` arrays. Each section stays hidden until it has at least one item.
