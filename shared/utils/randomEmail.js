export function generateRandomEmail(domain = 'qa.com.br') {
    const randomPart = Math.random().toString(36).slice(2, 10);
    const timePart = Date.now().toString(36);
    return `user_${timePart}_${randomPart}@${domain}`;
}
