import moment from "moment";

// Return date time with added offset so server will converted to +00.00
// 1 Minute to Milliseconds = 60000
export function adjustDateForTimeOffset(dateToAdjust) {
    var offsetMs = dateToAdjust.getTimezoneOffset() * 60000;
    return new Date(dateToAdjust.getTime() - offsetMs);
}

export function convertTimeToDateObj(timeSting: string) {
    var cdt = moment(timeSting, 'HH:mm:ss');
    return cdt.toDate();
}

export function convertDateTimeToTimeString(date: Date) {
    var cdt = moment(date).format("HH:mm:ss");
    return cdt;
}

// Return date time added to given offset for local time
// 1 Minute to Milliseconds = 60000
export function adjustDateTimeForTimeOffset(dateToAdjust, offsetMinutes) {
    if (dateToAdjust !== undefined && dateToAdjust !== null && new Date(dateToAdjust).getFullYear() !== 1970) {
        let offsetMs = (offsetMinutes * 60000 * -1) - dateToAdjust.getTimezoneOffset() * 60000;
        return new Date(dateToAdjust.getTime() + offsetMs);
    }
    else return null;
}

// Return date time added to given offset for local time
// 1 Minute to Milliseconds = 60000
export function adjustDateTimeMinutes(dateToAdjust: Date, offsetMinutes) {
    if (dateToAdjust !== undefined && dateToAdjust !== null && new Date(dateToAdjust).getFullYear() !== 1970) {
        let offsetMs = dateToAdjust.getTimezoneOffset() * 60000 - (offsetMinutes * 60000 * -1);
        let newDateObj = moment(dateToAdjust).add(offsetMs, 'milliseconds').toDate();
        return newDateObj;
    }
    else return null;
}