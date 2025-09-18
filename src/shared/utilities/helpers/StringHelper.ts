export class AddressHelper {
    static concatenate(...fields: (string | undefined | null)[]): string {
      return fields
        .filter(field => field)  // Filter out null/undefined/empty strings
        .join(' ');              // Join the remaining fields with a space
    }
  }