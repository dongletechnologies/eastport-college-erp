const fs = require("fs");
const path = require("path");

const envPath = path.resolve(process.cwd(), ".env");
if (!fs.existsSync(envPath)) {
  console.error("No .env found at", envPath);
  process.exit(1);
}

let content = fs.readFileSync(envPath, "utf8");

const updates = {
  SMS_PROVIDER: "OnfonMedia",
  SMS_GATEWAY_PROVIDER: "onfon",
  ONFON_API_URL: "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS",
  ONFON_API_KEY: "Ctu31x792GksQ8cPwZlMoyOADFLrq65aEeWRY4vNSzJTX0hg",
  ONFON_CLIENT_ID: "eastportint",
  ONFON_ACCESS_KEY: "eastportint",
  ONFON_SENDER_ID: "EASTPORTINT",
  SMS_SENDER_ID: "EASTPORTINT",
  SMS_USERNAME: "eastportint",
  SMS_CLIENT_ID: "eastportint",
  SMS_API_KEY: "Ctu31x792GksQ8cPwZlMoyOADFLrq65aEeWRY4vNSzJTX0hg"
};

for (const [k, v] of Object.entries(updates)) {
  const regex = new RegExp("^" + k + "=.*$", "m");
  if (regex.test(content)) {
    content = content.replace(regex, `${k}="${v}"`);
  } else {
    content += `\n${k}="${v}"`;
  }
}

fs.writeFileSync(envPath, content, "utf8");
console.log("Successfully synchronized Onfon SMS credentials in .env");
