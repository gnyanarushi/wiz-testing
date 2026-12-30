const { ImapFlow } = require("imapflow");
const { simpleParser } = require("mailparser");

const IMAP_CONFIG = {
  host: "imap.mail.yahoo.com",
  port: 993,
  secure: true,
  auth: {
    user: process.env.YAHOO_EMAIL,
    pass: process.env.YAHOO_APP_PASSWORD,
  },
};

// Establish Yahoo IMAP connection
async function createImapClient() {
  const client = new ImapFlow({
    ...IMAP_CONFIG , 
    logger: false
  });

  await client.connect();

  return client;
}

// Fetch emails from Yahoo Mail
async function fetchEmails({
  from,
  recipientEmail,
  maxResults = 20,
  since,
} = {}) {

  const client = await createImapClient();

  try {
    const lock = await client.getMailboxLock("INBOX");

    try {
      const criteria = {};

      if (from) {
        criteria.from = from;
      }

      if (recipientEmail) {
        criteria.to = recipientEmail;
      }

      if (since) {
        criteria.since = since;
      }

      const uids = await client.search(criteria, { uid: true });

      if (!uids || uids.length === 0) {
        return [];
      }

      // Fetch newest messages first
      const latestUids = uids
        .sort((a, b) => b - a)
        .slice(0, maxResults);

      const emailContents = [];

      for (const uid of latestUids) {
        const message = await client.fetchOne(
          uid,
          {
            source: true,
            envelope: true,
            internalDate: true,
          },
          { uid: true }
        );

        if (!message?.source) {
          continue;
        }

        const parsedEmail = await simpleParser(message.source);

        const toAddresses = (parsedEmail.to?.value || [])
          .map(address => address.address);

        // Filter exact recipient if supplied
        if (
          recipientEmail &&
          !toAddresses.some(
            address =>
              address.toLowerCase() === recipientEmail.toLowerCase()
          )
        ) {
          continue;
        }

        emailContents.push({
          id: uid,
          from: parsedEmail.from?.text,
          to: toAddresses.join(", "),
          subject: parsedEmail.subject,
          date: parsedEmail.date || message.internalDate,
          body: parsedEmail.text || parsedEmail.html || "",
        });
      }

      return emailContents;

    } finally {
      lock.release();
    }

  } finally {
    await client.logout();
  }
}



// Get emails sent by Glarimy admin
async function getEmailsFromGlarimyAdmin(recipientEmail) {
  return await fetchEmails({
    from: "admin@glarimy.com",
    recipientEmail,
    maxResults: 20,
    since: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
  });
}

// Extract temporary password
function extractTemporaryPassword(emailBody) {

  if (typeof emailBody !== "string" || !emailBody.trim()) {
    throw new Error("Email body is empty");
  }

  const patterns = [
    /Temporary Password\s*:\s*([^\s]+)/i,
    /Temporary Password\s*-\s*([^\s]+)/i,
    /Your password is\s*:\s*([^\s]+)/i,
    /Password\s*:\s*([^\s]+)/i,
  ];

  for (const pattern of patterns) {
    const match = emailBody.match(pattern);

    if (match) {
      return match[1].trim();
    }
  }

  throw new Error("Temporary password not found in email");
}

// Wait for temporary password email
const getPassword = async (recipientEmail) => {

  const maxAttempts = 10;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {

    console.log(`Checking Yahoo email... Attempt ${attempt}`);

    const emails = await getEmailsFromGlarimyAdmin(recipientEmail);

    for (const email of emails) {
      try {
        const password = extractTemporaryPassword(email.body);

        if (password) {
          console.log("Temporary password received!");
          return password;
        }

      } catch {
        console.log("Temporary Password not recieved"); 
      }
    }

    if (attempt < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  throw new Error(
    "Temporary password email not received within polling limit"
  );
};

module.exports = {
  getEmailsFromGlarimyAdmin,
  extractTemporaryPassword,
  getPassword,
};
