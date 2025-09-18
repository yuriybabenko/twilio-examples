const dotenv = require('dotenv');
const twilio = require("twilio");

dotenv.config({
    path: __dirname + '/.env'
});

let client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

async function listPhoneNumbers() {
    const numbers = await client.incomingPhoneNumbers.list({ limit: 20 });

    const phoneList = numbers.map(num => ({
        sid: num.sid,
        phoneNumber: num.phoneNumber,
        friendlyName: num.friendlyName
    }));

    return phoneList;
}

async function getCallChargesByNumber(client, phoneNumber, startDate, endDate) {
    let totalPrice = 0;
    let totalDurationMinutes = 0;
    let totalCalls = 0;

    const calls = await client.calls.list({
        from: phoneNumber,
        startDate,
        endDate,
        status: 'completed',
        limit: 1000  // Max page size
    });

    calls.forEach(call => {
        const price = parseFloat(call.price) || 0;
        totalPrice += price;
        totalDurationMinutes += (parseInt(call.duration) || 0) / 60;
        totalCalls++;
    });

    return { totalPrice, totalDurationMinutes, totalCalls };
}

async function getMessageChargesByNumber(client, phoneNumber, startDate, endDate) {
    let totalPrice = 0;
    let totalMessages = 0;

    const messages = await client.messages.list({
        from: phoneNumber,
        dateSentBefore: endDate,
        dateSentAfter: startDate,
        limit: 1000
    });

    messages.forEach(msg => {
        const price = parseFloat(msg.price) || 0;
        totalPrice += price;
        totalMessages++;
    });

    return { totalPrice, totalMessages };
}


async function aggregateResults() {
    let startDate = '2025-01-01';
    let endDate = '2025-12-31';

    const phoneList = await listPhoneNumbers();
    const results = {};

    for (const num of phoneList) {
        const phoneNum = num.phoneNumber;
        results[phoneNum] = {
            calls: await getCallChargesByNumber(client, phoneNum, startDate, endDate),
            messages: await getMessageChargesByNumber(client, phoneNum, startDate, endDate)
        };
    }

    console.log(results);

    return;
}

aggregateResults();

