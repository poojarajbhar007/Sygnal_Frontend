import moment from 'moment';
import { Day } from "@progress/kendo-date-math";
import * as _lodash from 'lodash';
import { ClientTypes, UnitTypes } from './base-components/scheduler/constants';
import { Constants } from '../../../../shared/constants/constant';
import { ShiftTypes } from './base-components/scheduler/constants';

export class RosterUtilityExtension {

    public getCurrentWeek() {
        return moment().toDate();
    }

    public getWeekStartDay() {
        return Day.Tuesday;
    }

    public getScheduleDuration(start: any, end: any) {
        if (!start || !end) return '';

        let now = moment(start);
        let end1 = moment(end);

        let duration = moment.duration(end1.diff(now));

        let startOffset = now.utcOffset();
        let endOffset = end1.utcOffset();

        let dstAdjustment = (startOffset > endOffset) ? -1 : (startOffset < endOffset) ? +1 : 0;

        let formattedDuration = (Math.floor(duration.asHours()) + dstAdjustment)
            + moment.utc(duration.asMilliseconds()).format(":mm");

        return formattedDuration;
    }
    
    public getValidInputDates(rowDetails: any): any {
        let start = moment(rowDetails.rosterStart).parseZone().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY);
        let startDate = new Date(start);

        let end = moment(rowDetails.rosterFinish).parseZone().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY);
        let endDate = new Date(end);

        return { rosterStart: startDate, rosterFinish: endDate };
    }

    public getFormattedDisplayDates(formGroup: any): any {
       
        if (formGroup['rosterStart'] && formGroup['rosterFinish']) {
            let start = moment(formGroup['rosterStart']).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) + '+00:00';
            formGroup['rosterStart'] = start;

            let end = moment(formGroup['rosterFinish']).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) + '+00:00';
            formGroup['rosterFinish'] = end;
        }
        return formGroup;
    }

    public calculateQuantity(rowData: any) {
        return rowData.quantity = rowData.unitId == UnitTypes.Hour ? rowData.quantity : 1;
    }

    public calculateShiftDuration(rowData: any) {
        const diffStart = moment(_lodash.cloneDeep(rowData['rosterStart']));
        const diffEnd = moment(_lodash.cloneDeep(rowData['rosterFinish']));
        return diffEnd.diff(diffStart, 'hours', true);
    }

    validateBoundariesForSleepoverInputs(data: any, rowIndex, billingDetails, clientTypeId: number) {

        const followingRowIndex = rowIndex + 1;
        const followingRow = billingDetails[followingRowIndex];

        const maxBoundaryAllowed = moment(new Date(data['rosterFinish']).setHours(7, 0, 0, 0)).utcOffset(0, true).format();
        if (clientTypeId == ClientTypes.NDIS) {
            if (data['rosterFinish'] > maxBoundaryAllowed) {
                return false;
            }
        }
        else {
            if (data['rosterFinish'] > followingRow['rosterStart']) {
                return false;
            }
        }
        return true;
    }

    validateRosterBoundaryInputs(data: any, rowIndex, isRosterStartUpdated, isRosterFinishUpdated, clientBillingDetails: any, shiftTypeId: any, clientTypeId: number) {
        if (isRosterFinishUpdated) {
            if (data['rosterFinish'] < data['rosterStart']) {
                return false;
            }
            const followingRowIndex = rowIndex + 1;
            const maxBoundaryAllowed = moment(new Date(data['rosterFinish']).setHours(7, 0, 0, 0)).utcOffset(0, true).format();

            const followingRow = clientBillingDetails[followingRowIndex];

            if (clientTypeId == ClientTypes.NDIS && shiftTypeId == ShiftTypes.sleepover) {
                if (data['rosterFinish'] > maxBoundaryAllowed) {
                    return false;
                }
            }
            else {
                if (followingRow && (data['rosterFinish'] > followingRow['rosterFinish'])) {
                    return false;
                }
            }
        }
        if (isRosterStartUpdated) {
            //check if larger than roster finish
            if (data['rosterFinish'] < data['rosterStart']) {
                return false;
            }
            const precedingRowIndex = rowIndex - 1;
            const precedingRow = clientBillingDetails[precedingRowIndex];
            if (precedingRow && (data['rosterStart'] < precedingRow['rosterStart'])) {
                return false;
            }
        }
        return true;
    }

    updateAdjacentShiftBoundary(formData: any, rowData: any, clientTypeId: number) {
        const rowIndex = rowData['rowIndex'];
        const isRosterStartUpdated = rowData['updatedFields']['isRosterStartUpdated'];
        const isRosterFininshUpdated = rowData['updatedFields']['isRosterFininshUpdated'];
        const clientBillingDetails = rowData['clientBillingDetails'];
        const followingRowIndex = rowIndex + 1;
        const precedingRowIndex = rowIndex - 1;
        const dataItem = rowData['dataItem'];

        if (isRosterStartUpdated || isRosterFininshUpdated) {
            formData.quantity = this.calculateShiftDuration(formData);

            if (isRosterStartUpdated) {
                const precedingRow = clientBillingDetails[precedingRowIndex];

                if (precedingRow) {
                    precedingRow['rosterFinish'] = formData['rosterStart'];
                    precedingRow.quantity = this.calculateShiftDuration(precedingRow);
                    precedingRow.billingAmount = this.calculateShiftBilling(precedingRow, clientTypeId);
                }

            }
            if (isRosterFininshUpdated) {
                const followingRow = clientBillingDetails[followingRowIndex];
                if (followingRow && (!(dataItem['shiftTypeId'] == 4 && followingRow['shiftTypeId'] == 1))) {
                    followingRow['rosterStart'] = formData['rosterFinish'];
                    followingRow.quantity = this.calculateShiftDuration(followingRow);
                    followingRow.billingAmount = this.calculateShiftBilling(followingRow, clientTypeId);
                }
            }
        }
    }

    calculateShiftBilling(shiftData: any, clientTypeId: number): number {
        
        if (shiftData !== undefined && shiftData !== null
            && shiftData.quantity !== undefined && shiftData.quantity !== null
            && shiftData.baseRate !== undefined && shiftData.baseRate !== null
            && clientTypeId !== undefined && clientTypeId !== null) {
            if(shiftData.shiftTypeId !== undefined && shiftData.shiftTypeId !== null && shiftData.shiftTypeId === 14 && shiftData.travelDistance !== undefined &&  shiftData.travelDistance !== null){
                return (shiftData.travelDistance * (shiftData.baseRate || 0));
            }

            if (clientTypeId == ClientTypes.NDIS) {
                if (shiftData.unitId == UnitTypes.Hour) {
                    return (shiftData.quantity * (shiftData.baseRate || 0));
                }
                else {
                    return shiftData.baseRate;
                }
            }
            else if ((clientTypeId == ClientTypes.AgedCare || clientTypeId == ClientTypes.ICare || clientTypeId == ClientTypes.Private) && (shiftData.unitId !== undefined && shiftData.unitId !== null && shiftData.unitId !== 0)) {
                if (shiftData.unitId == UnitTypes.Hour) {
                    return (shiftData.quantity * (shiftData.baseRate || 0));
                }
                else if (shiftData.unitId == UnitTypes.Each) {
                    return shiftData.baseRate;
                }
                else return 0;
            } else if ((clientTypeId == ClientTypes.AgedCare || clientTypeId == ClientTypes.ICare || clientTypeId == ClientTypes.Private) && (shiftData.unitId === undefined || shiftData.unitId === null || shiftData.unitId === 0)) {

                return (shiftData.quantity * (shiftData.baseRate || 0));
            }

            else return 0;
        }
        else return 0;
    }

    clearSplitDetailsOfBoundaryUpdatedRows(rowIndex, isRosterStartUpdated, isRosterFinishUpdated, clientBillingDetails) {
        const followingRowIndex = rowIndex + 1;
        const precedingRowIndex = rowIndex - 1;
        if (isRosterStartUpdated) {
            const precedingRow = clientBillingDetails[precedingRowIndex];
            if (precedingRow) {
                precedingRow.splitShiftDetails = [];
            }
        }
        if (isRosterFinishUpdated) {
            const followingRow = clientBillingDetails[followingRowIndex];
            if (followingRow) {
                followingRow.splitShiftDetails = [];
            }
        }
    }

    checkRosterDurationValidity(startDate: any, endDate: any, limit: number) {
        let start = moment(startDate);
        let end = moment(endDate);
        let duration = moment.duration(end.diff(start));
        let formattedDurationInHours = Math.floor(duration.asHours());
        let formattedDurationInMinutes = duration.get("minutes");
        let totalDuration = formattedDurationInHours + (formattedDurationInMinutes / 60);
        return totalDuration <= limit;
    }
}