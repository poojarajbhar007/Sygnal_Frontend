import { Component, Input } from '@angular/core';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { EventScheduleStatus } from "../constants";
import { Configuration } from 'src/shared/utilities/configuration';
import { State } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { finalize } from 'rxjs';
import { DataService } from 'src/shared/services/global/data.service';
import moment from 'moment';
import { ClientTypes, Constants } from 'src/shared/constants/constant';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';

@Component({
  selector: 'app-event-timeline',
  standalone: true,
  imports: [GenericSharedModule, SharedPipeModule],
  templateUrl: './event-timeline.component.html',
  styleUrl: './event-timeline.component.scss'
})
export class EventTimelineComponent {

  @Input() eventId;
  @Input() isBillableShift;
  @Input() clientTypeId;
  public isTimelineVisible = false;
  public eventScheduleStatusCodes = EventScheduleStatus;
  public state: State;
  public paginationConfig: PagerSettings;
  public gridData: GridDataResult;
  public timelineDetails;
  public cancelStatusText;
  public model;
  public clientTypes = ClientTypes;
  public cancelledWithoutBilling = false;

  constructor(private configs: Configuration,
    private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService,
    private dataService: DataService,
    private notificationService: NotificationHandlerService) {
    this.state = _paginationService.state;
    this.paginationConfig = _paginationService.paginationConfig;
  }

  toggleView(dataItem: any): void {
    dataItem.showFull = !dataItem.showFull;
  }

  shouldShowToggle(text: string): boolean {
    return text?.length > 57;
  }

  private getInitialState() {
    return {
      skip: 0,
      take: 10,
      sort: []
    };
  }

  public getTimeline() {
    this.state = this.getInitialState();
    this.getTimelineDetails();
  }

  public getTimelineDetails() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.rosterController + this.configs.getTimelineDataByShiftId;
    let sortOrder: string | undefined;
    let orderByColumnName: string | undefined;

    if (this.state.sort && this.state.sort.length > 0 && this.state.sort[0]?.dir && this.state.sort[0]?.field) {
      sortOrder = this.state.sort[0].dir;
      orderByColumnName = this.state.sort[0].field;
    }

    const payload = {
      shiftId: parseInt(this.eventId),
      orderByColumnName: orderByColumnName || null,
      sortOrder: sortOrder || null,
      take: this.state?.take || 0,
      skip: this.state?.skip || 0
    };

    this.dataService.getAllByPost<any>(url, payload)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            if (data.returnObject) {
              this.isTimelineVisible = true;
              this.timelineDetails = data.returnObject;
              this.model = data.returnObject.auditData.auditData;
              this.model.forEach((d) => {
                if (d.createdDate) {
                  d.createdDate = moment.utc(d.createdDate);
                  d.createdDateWithoutTime = new Date(d.createdDate);
                  d.createdDateWithoutTime.setHours(0, 0, 0, 0)
                }
              });
              this.gridData = { data: data.returnObject.auditData.auditData, total: data.returnObject.auditData.totalCount }
              const statusDetails = data.returnObject.shiftData?.statusDetails ?? [];
              const resourceStatuses = data.returnObject.resourceData?.[0]?.statusDetails ?? [];
              const clientStatuses = data.returnObject.clientData?.[0]?.statusDetails ?? [];

              const hasCancelled = statusDetails.some(s => s.statusId === this.eventScheduleStatusCodes.cancelled);

              if (hasCancelled) {
                const resourceCancelledStatusId = resourceStatuses.find(s =>
                  s.statusId === this.eventScheduleStatusCodes.cancelledWithoutPayroll ||
                  s.statusId === this.eventScheduleStatusCodes.cancelledWithPayroll
                )?.statusId;

                const clientCancelledStatusId = clientStatuses.find(s =>
                  s.statusId === this.eventScheduleStatusCodes.cancelledWithOutBilling ||
                  s.statusId === this.eventScheduleStatusCodes.cancelledWithBilling
                )?.statusId;

                let cancelText = 'Cancelled';
                const parts: string[] = [];

                if (resourceCancelledStatusId === this.eventScheduleStatusCodes.cancelledWithoutPayroll) {
                  parts.push('Without Payroll');
                } else if (resourceCancelledStatusId === this.eventScheduleStatusCodes.cancelledWithPayroll) {
                  parts.push('With Payroll');
                }

                if (clientCancelledStatusId === this.eventScheduleStatusCodes.cancelledWithOutBilling) {
                  this.cancelledWithoutBilling = true;
                  parts.push('Without Billing');
                } else if (clientCancelledStatusId === this.eventScheduleStatusCodes.cancelledWithBilling) {
                  parts.push('With Billing');
                }

                if (parts.length === 2) {
                  const [first, second] = parts;
                  const [prefix1, label1] = first.split(' ');
                  const [prefix2, label2] = second.split(' ');

                  if (prefix1 === prefix2) {
                    cancelText += ` ${prefix1} ${label1} and ${label2}`;
                  } else {
                    cancelText += ` ${first} and ${second}`;
                  }
                } else if (parts.length === 1) {
                  cancelText += ` ${parts[0]}`;
                }

                this.cancelStatusText = cancelText;
              } else {
                this.cancelStatusText = '';
              }

            } else {
              this.gridData = { data: [], total: 0 };
            }
          }
          else {
            this.notificationService.error(null);
          }
        }
        else {
          this.notificationService.error(null);
        }
      })
  }

  get hasPublishStatus(): boolean {
    return this.timelineDetails?.shiftData?.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.published) ?? false;
  }

  get publishStatusDate(): string | null {
    const status = this.timelineDetails?.shiftData?.statusDetails?.find(s => s.statusId === this.eventScheduleStatusCodes.published);
    if (status) {
      return this.getLocalDate(status.deviceDateTime);
    }
    else {
      return null;
    }
  }

  get invoicedDate(): string | null {
    const invoicedStatus = this.timelineDetails?.shiftData?.statusDetails?.find(
      s => (s.statusId === this.eventScheduleStatusCodes.approved || s.statusId === this.eventScheduleStatusCodes.cancelled) && s.isInvoiced
    );
    if (invoicedStatus?.deviceDateTime) {
      return this.getLocalDate(invoicedStatus.deviceDateTime);
    }
    else {
      return null;
    }
  }

  get hasApprovedStatus(): boolean {
    return this.timelineDetails?.shiftData?.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.approved) ?? false;
  }

  get approvedStatusDate(): string | null {
    const status = this.timelineDetails?.shiftData?.statusDetails?.find(s => (s.statusId === this.eventScheduleStatusCodes.approved || s.statusId === this.eventScheduleStatusCodes.cancelled) && !s.isInvoiced);
    if (status?.deviceDateTime) {
      return this.getLocalDate(status.deviceDateTime);
    }
    else {
      return null;
    }
  }

  get hasCancelledStatus(): boolean {
    return this.timelineDetails?.shiftData?.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.cancelled) ?? false;
  }

  get cancelledStatusDate(): string | null {
    const status = this.timelineDetails?.shiftData?.statusDetails?.find(s => s.statusId === this.eventScheduleStatusCodes.cancelled);
    if (status?.deviceDateTime) {
      return this.getLocalDate(status.deviceDateTime);
    }
    else {
      return null;
    }
  }

  get hasDeletedStatus(): boolean {
    return this.timelineDetails?.shiftData?.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.deleted) ?? false;
  }

  get deletedStatusDate(): string | null {
    const status = this.timelineDetails?.shiftData?.statusDetails?.find(s => s.statusId === this.eventScheduleStatusCodes.deleted);
    if (status?.deviceDateTime) {
      return this.getLocalDate(status.deviceDateTime);
    }
    else {
      return null;
    }
  }

  hasResourceStatus(): boolean {
    return this.timelineDetails?.resourceData?.some(resource =>
      resource.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationAccept || s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationReject)
    );
  }

  getLocalDate(date) {
    var stillUtc = moment.utc(date).toDate();
    return moment(stillUtc).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
  }

  resourcePayrollApproved(): boolean {
    return this.timelineDetails?.resourceData?.some(resource =>
      resource.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationApprove || s.statusId === this.eventScheduleStatusCodes.cancelledWithPayroll)
    );
  }

  resourcePayrollCancelled(): boolean {
    return this.timelineDetails?.resourceData?.some(resource =>
      resource.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.cancelledWithoutPayroll)
    );
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.getTimelineDetails();
  }
  
  get resourceClockTimes(): { [name: string]: { clockIn: string | null; clockOut: string | null } } {
    const result: { [name: string]: { clockIn: string | null; clockOut: string | null } } = {};

    for (const resource of this.timelineDetails?.resourceData ?? []) {
      const clockIn = resource.statusDetails?.find(
        s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationClockIn
      );
      const clockOut = resource.statusDetails?.find(
        s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationClockOut
      );

      result[resource.name] = {
        clockIn: clockIn ? clockIn.deviceDateTime : null,
        clockOut: clockOut ? clockOut.deviceDateTime : null
      };
    }

    return result;
  }

  get isMultiResource(): boolean {
    return (this.timelineDetails?.resourceData?.length ?? 0) > 1;
  }

  get clockInDate(): string | null {
    const firstResource = this.timelineDetails?.resourceData?.[0];
    const clockIn = firstResource?.statusDetails?.find(
      s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationClockIn
    );
    return clockIn ? clockIn.deviceDateTime : null;
  }

  get clockOutDate(): string | null {
    const firstResource = this.timelineDetails?.resourceData?.[0];
    const clockOut = firstResource?.statusDetails?.find(
      s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationClockOut
    );
    return clockOut ? clockOut.deviceDateTime : null;
  }

  get allResourcesClockedInAndOut(): boolean {
    const resources = this.timelineDetails?.resourceData ?? [];
    return resources.length > 0 && resources.every(r =>
      r.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationClockIn) &&
      r.statusDetails?.some(s => s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationClockOut)
    );
  }
  
  getAcceptOrRejectStatus(resource: any): any {
    return resource.statusDetails?.find((s: any) =>
      s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationAccept ||
      s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationReject);
  }

  hasReviewStatus(resource: any): boolean {
    return resource.statusDetails?.some((s: any) =>
      s.statusId === this.eventScheduleStatusCodes.shiftResourceAllocationReview);
  }

}