import { BaseEditService, SchedulerModelFields } from '@progress/kendo-angular-scheduler';
import { Observable, zip } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import * as _ from 'underscore';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import moment from 'moment-timezone';
import * as _lodash from 'lodash';

const fields: SchedulerModelFields = {
    id: 'id',
    title: 'title',
    description: 'clientType',
    start: 'start',
    end: 'end',
    isAllDay: 'isAllDay'
};

@Injectable()
export class EditRosterviewClientService extends BaseEditService<MyEvent> {
    public loading = false;

    public myEvents: any[] = [];
    public currentEvents: any[] = [];
    public groupingData: any[] = [];
    private dataRetrievalParams: any;
    public selectedViewIndex: number = 1;
    public isActiveAndAll: number = 1;
    public total: number;
    public pageSize: number;
    public totalPages: number = 0;
    public users: any[];
    public eventDetailsError: boolean;

    public groupingDetails = {
        name: 'resources',
        data: [],
        field: 'groupingData',
        valueField: 'userId',
        textField: 'userName',
        colorField: 'color'
    };

    public resources: any = [
        {
            name: 'resources',
            data: [
                {}
            ],
            field: 'groupingData',
            valueField: 'userId',
            textField: 'userName',
            colorField: 'color'
        }];
    public isEventsLoading = true;

    constructor(private _dataService: DataService, private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService, private configs: Configuration) {
        super(fields);
        this.pageSize = this.configs.schedulerPageSize;
    }

    public read(filtrationCriterion: any): void {
        if (!_.isEmpty(filtrationCriterion)) {
            this.dataRetrievalParams = filtrationCriterion;
            this.getEventListDetails(filtrationCriterion);
        }
    }

    async getEventListDetails(filtrationCriterion, isScroll: boolean = false) {
        this.isEventsLoading = true;
        this.pageSize = (filtrationCriterion.rosterViewType == 4 || this.selectedViewIndex == 2) ? 10 : this.configs.schedulerPageSize;
        this.blockUIService.startBlockUILoader();
        
        const url = `${this.configs.rosterController}GetEventsByFilteredCriterion`;
        const start = moment(filtrationCriterion.start).utcOffset(0, true).format();
        const end = moment(filtrationCriterion.end).utcOffset(0, true).format();
        const params = {
            startDate: start, endDate: end, rosterViewType: filtrationCriterion.rosterViewType, groupingId: filtrationCriterion.groupingId, caseManagerId: filtrationCriterion.caseManagerId, shiftStatusId: filtrationCriterion.shiftStatusId,
            clientIds: filtrationCriterion.clientId, subsidiaryId: filtrationCriterion.subsidiaryId, errorEventId: filtrationCriterion.errorEventId.length > 0 ? filtrationCriterion.errorEventId : 0, //isShitsOnlyRequest: this.groupingData?.length > 0,
            resourceId: filtrationCriterion.resourceId, clientTypeId: filtrationCriterion.clientTypeId, isUnallocatedShifts: filtrationCriterion.isUnallocatedShifts, isRejectedShifts: filtrationCriterion.isRejectedShifts, pageSize: this.pageSize,
            pageNo: filtrationCriterion['pageNo'], rosterDisplayIndex: this.selectedViewIndex, isActive: this.isActiveAndAll,
            isUnallocatedShow: filtrationCriterion.isUnallocatedShow,
            isBillableShiftsOnly: filtrationCriterion.rosterViewType !== 2 ? filtrationCriterion.isBillableShiftsOnly: false
        };
    
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                data => {
                    if (data && !data.isError) {
                        this.eventDetailsError = false;
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.users = response.referencedDetails;
                            response.referncedDataTotal = response.referncedDataTotal > 0 ? response.referncedDataTotal : response.total;
                            this.totalPages = Math.ceil(response.referncedDataTotal / this.pageSize);
                            this.formEventList(response, filtrationCriterion.groupingId, isScroll);
                        }
                    } else if (data.isError) {
                        this.eventDetailsError = true;
                        this.notificationService.error(data.messages[0]?.description || 'Unknown error');
                    }
                    this.isEventsLoading = false;
                },
                () => {
                    this.notificationService.error('An error occurred during data retrieval');
                }
            );
    }
    
    public formEventList(response: any, groupingDetails: any[], isScroll: boolean = false) {
        this.myEvents = response.eventListDetails;
        this.total = response.referncedDataTotal ?? this.total;
    
        if (response.referencedDetails) {
            // If scrolling, append the new data; otherwise, replace with the new data
            this.groupingData = isScroll ? [...this.groupingData, ...response.referencedDetails] : response.referencedDetails;
            
            // Now call the function to bind resources and append them in batches
            this.formGroupingData(groupingDetails);
            this.fetch(isScroll);
        }
    }
    
    
    formGroupingData(groupingDetails: any[]) {
            this.bindResourcesPeriodically(groupingDetails);
    }
    
    bindResourcesPeriodically(groupingDetails: any[]) {
        // Bind all data at once
        this.groupingDetails['data'] = [...this.groupingData];
        this.resources = [this.groupingDetails];
    }


    protected save(created: MyEvent[], updated: MyEvent[], deleted: MyEvent[]): void {
        const completed = [];
        if (deleted.length) {
            completed.push(this.fetch());
            this.data = _.without(this.data, _.findWhere(this.data, {
                id: deleted[0].id
            }));
            //this.fetch(CREATE_ACTION, deleted);
        }

        if (updated.length) {
            var updatedEvent = _.findWhere(this.myEvents, {
                id: updated[0].id
            });

            if (updatedEvent) {
                updatedEvent['title'] = updated[0].title;
                updatedEvent['start'] = updated[0].start;
                updatedEvent['end'] = updated[0].end;
                let eventResources = updated[0]['eventResources'];
                if (eventResources && eventResources.length) {
                    let resourceIds = [];
                    _.each(eventResources, function (resource, i) {
                        resourceIds.push(resource.userId);
                    }, this);
                    updatedEvent['groupingData'] = resourceIds;
                }
                //this.fetch(UPDATE_ACTION, updated);
                this.read(this.dataRetrievalParams);
            }
        }

        if (created.length) {

            created[0].isAllDay = true;
            let eventResources = created[0]['eventResources'];
            if (eventResources && eventResources.length) {
                let resourceIds = [];
                _.each(eventResources, function (resource, i) {
                    resourceIds.push(resource.userId);
                }, this);
                created[0]['groupingData'] = resourceIds;
            }
            else {
                created[0]['groupingData'] = [0];
            }
            this.myEvents.push(created[0]);
            //this.fetch(CREATE_ACTION, created);
            this.read(this.dataRetrievalParams);
        }
        zip(...completed).subscribe((data) => {
            //this.read()
        });
    }

    public fetch(isScroll: boolean = false): Observable<any[]> {
        this.loading = false;
        this.data = this.myEvents.map(item => this.readEvent(item));
        this.currentEvents = isScroll ? [...this.currentEvents, ...this.data] : this.data;
        this.source.next(this.currentEvents);
        return of(this.currentEvents);
    }

    private readEvent(item: any): MyEvent {
        item.isAllDay = this.selectedViewIndex === 0 || this.selectedViewIndex === 3 ? false : true;
    
        const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
        const start = moment.utc(item.start);
        const end = moment.utc(item.end);
    
        const startLocal = start.clone().tz(browserTimeZone, true);
        const endLocal = end.clone().tz(browserTimeZone, true);
    
        const startUtc = moment.tz(startLocal.format(), browserTimeZone).utc();
        const endUtc = moment.tz(endLocal.format(), browserTimeZone).utc();
    
        return {
            ...item,
            start: startUtc.toDate(),
            end: endUtc.toDate()
        };
    }    
    
    private serializeModels(events: MyEvent[]): string {
        if (!events) {
            return '';
        }

        const data = events.map(event => ({
            ...event
        }));

        return `&models=${JSON.stringify(data)}`;
    }

    public resetData() {
        this.source.next([]);
        this.resources = [];
        this.groupingData = [];
    }
}

export interface MyEvent {
    id?: number;
    title?: string;
    start?: Date;
    end?: Date;
    isAllDay?: boolean;
    resourceId?: number;
    eventTypeId: number;
    noOfResourcesRequired: number;
    addressDetails: any;
    eventClients: any[];
    eventResources: any[];
    eventBusinessPartners: any[];
    eventSubsidiaries: any[];
    statusLabel: string;
    statusId: number;
    isErrorneous: boolean;
    isRecurred: boolean;
    isDeletable: boolean;
    overallResourceStatus: boolean;
}