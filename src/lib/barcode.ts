const oddPatterns = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const evenPatterns = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const rightPatterns = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const firstDigitParity = ['OOOOOO', 'OOEOEE', 'OOEEOE', 'OOEEEO', 'OEOOEE', 'OEEOOE', 'OEEEOO', 'OEOEOE', 'OEOEEO', 'OEEOEO'];

export function generateEan13(): string {
    const digits = new Uint8Array(12);
    window.crypto.getRandomValues(digits);

    const payload = Array.from(digits, (digit) => String(digit % 10)).join('');
    const checksum = calculateEan13Checksum(payload);

    return `${payload}${checksum}`;
}

export function encodeEan13(value: string): boolean[] | null {
    if (!/^\d{13}$/.test(value) || calculateEan13Checksum(value.slice(0, 12)) !== value[12]) {
        return null;
    }

    const parity = firstDigitParity[Number(value[0])];
    let pattern = '101';

    for (let index = 1; index <= 6; index += 1) {
        const digit = Number(value[index]);
        pattern += parity[index - 1] === 'O' ? oddPatterns[digit] : evenPatterns[digit];
    }

    pattern += '01010';

    for (let index = 7; index < 13; index += 1) {
        pattern += rightPatterns[Number(value[index])];
    }

    pattern += '101';

    return Array.from(pattern, (module) => module === '1');
}

function calculateEan13Checksum(payload: string): string {
    const weightedSum = Array.from(payload, (digit, index) => Number(digit) * (index % 2 === 0 ? 1 : 3))
        .reduce((total, value) => total + value, 0);

    return String((10 - (weightedSum % 10)) % 10);
}
