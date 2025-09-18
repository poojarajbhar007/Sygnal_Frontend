import { Injectable } from '@angular/core';
import { Configuration } from 'src/shared/utilities/configuration';
import { EventTypes } from '../../constants/constant';
import { DataService } from './data.service';

@Injectable()
export class CalendarService {

    calendarEvents: any[];

    constructor(private _dataService: DataService, private configService: Configuration) {
        this.getCalendarEvents();
    }

    getCalendarEvents() {

        const actionUrl = this.configService.calendarEventController + this.configService.getCalendarEvents;
        const params: any = {
            eventTypeId: EventTypes.Public
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.calendarEvents = data.returnObject;
                    }
                }
                else {
                    this.calendarEvents = [];
                }
            },
                error => {
                    this.calendarEvents = [];
                });
    }

    public getDaysCount(date1, date2, dayToSearch, stateId = 0) {

        let daysArray = [];
        let week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        if (dayToSearch == "Weekdays") {
            daysArray = ["Mon", "Tue", "Wed", "Thu", "Fri"];
        }
        else if (dayToSearch == "Monday") {
            daysArray = ["Mon"];
        } else if (dayToSearch == "Tuesday") {
            daysArray = ["Tue"];
        }
        else if (dayToSearch == "Wednesday") {
            daysArray = ["Wed"];
        }
        else if (dayToSearch == "Thursday") {
            daysArray = ["Thu"];
        }
        else if (dayToSearch == "Friday") {
            daysArray = ["Fri"];
        }
        else if (dayToSearch == "Saturday") {
            daysArray = ["Sat"];
        }
        else if (dayToSearch == "Sunday") {
            daysArray = ["Sun"];
        }
        else if (dayToSearch == "Public Holiday") {
            //Check from Calendar event
            daysArray = [];
        }
        else
            return 0;

        var dateObj1 = new Date(date1);
        var dateObj2 = new Date(date2);

        var count = 0;

        while (dateObj1.getTime() <= dateObj2.getTime()) {
            if (daysArray.includes(week[dateObj1.getDay()])) {
                count++
            }

            if (dayToSearch == "Public Holiday") {
                const calendarPublicHolidays = this.calendarEvents.filter(x => stateId == 0 ? (x.calendarEventTypeId == EventTypes.Public) : (x.calendarEventTypeId == EventTypes.Public && x.stateId == stateId));
                if (calendarPublicHolidays) {
                    calendarPublicHolidays.forEach(element => {
                        if (dateObj1.toISOString() == new Date(element.startDate).toISOString()) {
                            count++;
                        }
                    });
                }
            }

            dateObj1.setDate(dateObj1.getDate() + 1);
        }

        return count;
    }

    public getDaysCountSummary(date1, date2, stateId = 0, suburbId = null) {

        if (suburbId === undefined) { suburbId = null; }

        const daysArray = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        var dateObj1 = new Date(date1);
        var dateObj2 = new Date(date2);

        var daysSummary: any = {};
        daysSummary.mondays = 0;
        daysSummary.tuesdays = 0;
        daysSummary.wednesdays = 0;
        daysSummary.thursdays = 0;
        daysSummary.fridays = 0;
        daysSummary.saturdays = 0;
        daysSummary.sundays = 0;
        daysSummary.weekdays = 0;
        daysSummary.publicHolidays = 0;
        daysSummary.noOfWeeks = 0;

        let isWeekStarted = false;

        while (dateObj1.getTime() <= dateObj2.getTime()) {

            const calendarPublicHolidays = this.calendarEvents.filter(x => stateId == 0 ? (x.calendarEventTypeId == EventTypes.Public) : suburbId == 0 ? (x.calendarEventTypeId == EventTypes.Public && x.stateId == stateId) : (x.calendarEventTypeId == EventTypes.Public && x.stateId == stateId && x.suburbId == suburbId));

            const isHoliday = calendarPublicHolidays.find(x => new Date(x.startDate).toISOString() == dateObj1.toISOString()) == undefined ? false : true;

            // Exclude holidays
            if (daysArray.includes(week[dateObj1.getDay()]) && !isHoliday) {

                const currentDay = week[dateObj1.getDay()];

                if (currentDay == "Mon") {
                    daysSummary.mondays++;
                    daysSummary.weekdays++;
                } else if (currentDay == "Tue") {
                    daysSummary.tuesdays++;
                    daysSummary.weekdays++;
                }
                else if (currentDay == "Wed") {
                    daysSummary.wednesdays++;
                    daysSummary.weekdays++;
                }
                else if (currentDay == "Thu") {
                    daysSummary.thursdays++;
                    daysSummary.weekdays++;
                }
                else if (currentDay == "Fri") {
                    daysSummary.fridays++;
                    daysSummary.weekdays++;
                }
                else if (currentDay == "Sat") {
                    daysSummary.saturdays++;
                }
                else if (currentDay == "Sun") {
                    daysSummary.sundays++;
                }
            }
            else if (isHoliday) {
                daysSummary.publicHolidays++;
            }

            // Calculate noOfWeeks
            if (daysArray.includes(week[dateObj1.getDay()])) {

                let currentDay = week[dateObj1.getDay()];

                if (currentDay == "Mon") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                } else if (currentDay == "Tue") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                }
                else if (currentDay == "Wed") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                }
                else if (currentDay == "Thu") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                }
                else if (currentDay == "Fri") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                }
                else if (currentDay == "Sat") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                }
                else if (currentDay == "Sun") {
                    if (!isWeekStarted) {
                        daysSummary.noOfWeeks++;
                        isWeekStarted = true;
                    }
                    isWeekStarted = false;
                }
            }

            dateObj1.setDate(dateObj1.getDate() + 1);
        }

        return daysSummary;
    }
}
