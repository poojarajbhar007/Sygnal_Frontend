import { PipeTransform, Pipe } from '@angular/core';
import { AgreementStatusTypes, CurrencyTypes, FormCategory, ItemStatusType, PricingType, PublishedType, RetirementStatusType, UnitType, WeekType } from '../../app/member-portal/settings/constants';
//import { PricingType, UnitType, RetirementStatusType, CurrencyTypes, ItemStatusType, PublishedType, FormCategory, AgreementStatusTypes} from '../../constants';

@Pipe({
    name: 'getDisplayValue',
    pure: true
})

export class GetDisplayValuePipe implements PipeTransform {

    transform(value: any, args: any): any {
        return this.deriveDisplayValue(value, args);
    }

    deriveDisplayValue(itemId: any, displayType: any) {

        var displayValue: string = "";
        if (displayType == 1) {
            if (itemId == 1)
                displayValue = PricingType.locationBased;
            else if (itemId == 2)
                displayValue = PricingType.stateBased;
            else if (itemId == 3)
                displayValue = PricingType.na;
        }
        else if (displayType == 2) {
            if (itemId == 1)
                displayValue = UnitType.each;
            else if (itemId == 2)
                displayValue = UnitType.hour;
            else if (itemId == 3)
                displayValue = UnitType.day;
            else if (itemId == 4)
                displayValue = UnitType.week;
            else if (itemId == 5)
                displayValue = UnitType.month;
            else if (itemId == 6)
                displayValue = UnitType.year;
        }
        else if (displayType == 3) {
            if (itemId)
                displayValue = RetirementStatusType.active;
            else if (!itemId)
                displayValue = RetirementStatusType.retired;
        }
        else if (displayType == 4) {
            displayValue = itemId + CurrencyTypes.aud;
        }
        else if (displayType == 5) {
            if (itemId)
                displayValue = ItemStatusType.active;
            else if (!itemId)
                displayValue = ItemStatusType.inactive;
        }
        else if (displayType == 6) {
            if (itemId)
                displayValue = PublishedType.active;
            else if (!itemId)
                displayValue = PublishedType.inactive;
        }
        else if (displayType == 7) {
            if (itemId == 1)
                displayValue = FormCategory.agreement;
            else if (itemId == 2)
                displayValue = FormCategory.ndis;
            else if (itemId == 3)
                displayValue = FormCategory.clientDetails;
            else if (itemId == 4)
                displayValue = FormCategory.incidentPrimary;
            else if (itemId == 5)
                displayValue = FormCategory.incidentSecondary;
        }

        else if (displayType == 8) {
            if (itemId)
                displayValue = AgreementStatusTypes.passed;
            else if (itemId)
                displayValue = AgreementStatusTypes.failed;
        }
        else if (displayType == 9) {
            if (itemId == 1)
                displayValue = UnitType.each;
            else if (itemId == 2)
                displayValue = UnitType.hour;
        }
        else if (displayType == 10) {
            if (itemId == 5)
                displayValue = WeekType.saturday;
            else if (itemId == 6)
                displayValue = WeekType.sunday;
            else if (itemId == 7)
                displayValue = WeekType.publicHoliday;
            else if (itemId == 8)
                displayValue = WeekType.weekdays;
            else if (itemId == 4)
                displayValue = WeekType.sleepover;
            else if (itemId == 9)
                displayValue = WeekType.afternoon;
            else if (itemId == 10)
                displayValue = WeekType.night;
        }
        else if (displayType == 11) {
            if (itemId == 4)
                displayValue = WeekType.sleepover;
            else if (itemId == 5)
                displayValue = WeekType.saturday;
            else if (itemId == 6)
                displayValue = WeekType.sunday;
            else if (itemId == 7)
                displayValue = WeekType.publicHoliday;
            else if (itemId == 11)
                displayValue = WeekType.Weekday7am8pm;
            else if (itemId == 12)
                displayValue = WeekType.WeekdayPenalty;

        }
        else if (displayType == 12) {
            if (itemId == 1)
                displayValue = WeekType.weekdayDaytimeSupport;
            else if (itemId == 2)
                displayValue = WeekType.weekdayEvening;
            else if (itemId == 3)
                displayValue = WeekType.weekdayNight;
            else if (itemId == 4)
                displayValue = WeekType.sleepover;
            else if (itemId == 5)
                displayValue = WeekType.saturday;
            else if (itemId == 6)
                displayValue = WeekType.sunday;
            else if (itemId == 7)
                displayValue = WeekType.publicHoliday;
        }

        return displayValue;
    }
}