import { Component, ElementRef, EventEmitter, Inject, OnInit, ViewChild } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { ActivatedRoute } from '@angular/router';
import { GlobalFilters } from 'src/shared/constants/constant';
import { Subject, Subscription } from 'rxjs';
@Component({
    selector: 'app-email-sms-users-dialog',
    templateUrl: './email-sms-users-dialog.component.html',
})

export class EmailSMSUsersDialogComponent implements OnInit {

    private notifiactionTypeId = 0;
    private subsidaryId = 0;
    private notificationMethod = 1;
    public clients = [];
    public isAllChecked = false;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public filteredSubsidiaryList: any;
    public globalSearchPlaceholder = '';
    public filteredClientList = [];
    @ViewChild('searchField') searchField: ElementRef;
    onAdd = new EventEmitter();

    private languageFileObject: any;

    constructor(public dialogRef: MatDialogRef<EmailSMSUsersDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private route: ActivatedRoute
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private paginationService: PaginationConfigService) {
        this.languageFileObject = configService.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.notifiactionTypeId = data.notifcationTypeId;
        this.subsidaryId = data.subsidaryId;
        this.notificationMethod = data.notificationMethod;
        this.retrieveData();
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.SubsidiaryUserSearch.join(', ');
    }

    ngOnInit(): void {
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => {
                this.state.skip = 0;
                this.retrieveData(event);
            });
    }

    retrieveData(gSearch: any=null) {
        this.blockUIService.startBlockUILoader();
        const endpointUrl: string = this.configService.emailSMSAlertController + 'GetSubsidiaryUsers';
        let param = {
            subsidiaryId: Number(this.subsidaryId),
            notifcationTypeId: Number(this.notifiactionTypeId),
            notificationMethod: this.notificationMethod,
            search: gSearch && gSearch != null ? gSearch.toLowerCase() : ""
        };

        this._dataService.getAllByGet<any>(endpointUrl, param)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.clients = data.returnObject;
                        if (this.filteredClientList.length === 0) {
                            this.filteredClientList = this.clients.filter(a => a.isSelected === true);
                        }
                        this.bindData(param);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                () => { this.notificationService.error(null); });
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    bindData(param: any) {

        this.clients.map(a => { a.userId = a.id, a.subsidiaryId = param.subsidiaryId, a.notifcationTypeId = param.notifcationTypeId, a.notificationMethod = this.notificationMethod });
        this.gridData = process(this.clients, this.state);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.clients, this.state);
    }

    selectAllFields(data: any) {
        const isChecked = data.target.checked;
        this.clients.map(a => { a.isSelected = isChecked; });
        if (isChecked) {
            this.filteredClientList = this.clients.map(client => ({ ...client }));
        } else {
            this.filteredClientList = [];
        }
        this.isAllChecked = isChecked;
    }    

    selectFields(event: any, changedClient: any) {
        const clientFromList = this.clients.find(c => c.id === changedClient.id);
        if (!clientFromList) return;

        const isChecked = event.target.checked;
        clientFromList.isSelected = isChecked;

        const index = this.filteredClientList.findIndex(c => c.id === changedClient.id);

        if (index === -1 && isChecked) {
            this.filteredClientList.push({ ...clientFromList });
        } else if (!isChecked && index !== -1) {
            this.filteredClientList[index].isSelected = false;
        }

        this.isAllChecked = this.clients.every(c => c.isSelected);
    }    

    add() {

        const model = this.filteredClientList;
        if (model.length > 0) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.emailSMSAlertController + 'SaveNotifications';

            this._dataService.add<any>(actionUrl, model)

                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this.onAdd.emit(data.returnObject);
                        }
                        else { this.notificationService.error(null); }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
        else {
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.Dialog.ValidationMsg, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Warning });
        }
    }

    closeDialog() { this.dialogRef.close(); }
}