/**
 * Format phone number with Portugal country code (351) if needed
 * @param phoneNumber - Phone number to format (can include non-numeric characters)
 * @returns Formatted phone number with country code
 */
export function formatPhoneNumber(phoneNumber: string): string {
  const cleanedNumber = phoneNumber.replace(/\D/g, "");

  // Add Portugal country code if number has 9 digits and starts with 9
  if (cleanedNumber.length === 9 && cleanedNumber.startsWith("9")) {
    return "351" + cleanedNumber;
  }

  return cleanedNumber;
}

/**
 * Extract object ID from Bitrix24 file URL
 * @param url - Bitrix24 file URL
 * @returns Object ID or null if not found
 */
export function getObjectIdFromUrl(url: string): string | null {
  const match = url.match(/objectId=(\d+)/);
  return match ? match[1] : null;
}

/**
 * Check if URL is a public Bitrix24 file link
 * @param url - URL to check
 * @returns True if URL is a public link
 */
export function isPublicBitrixLink(url: string): boolean {
  return url.includes("ajax.php?action=bizproc.file.show");
}
