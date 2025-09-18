import { ActivatedRoute, Router } from '@angular/router';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { OnInit, Component, Inject } from '@angular/core';
import { PagerSettings, GridDataResult, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { PermissionList } from '../../../../../../shared/models/PermissionList.model';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { MatDialog, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { EmailSMSUsersDialogComponent } from '../email-sms-users-dialog/email-sms-users-dialog.component';
import { UntypedFormGroup } from '@angular/forms';
import { NotificationMethodTypes } from '../../../constants';

@Component({
    selector: 'email-sms-alert-landing',
    templateUrl: './email-sms-alert-landing.component.html'
})

export class EmailSMSAlertLandingComponent implements OnInit {

    public gridData: GridDataResult;
    public gridDataSMS: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public itemList: any[];
    public itemListSMS: any[];
    private subsidaryId = 0;
    public clientForm: UntypedFormGroup;
    public clientFormSMS: UntypedFormGroup;
    isSaveClicked = false;
    public tabIndex = 0;
    public notifyMethod = 0;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private paginationService: PaginationConfigService, private emailSMSAlerthDialog: MatDialog,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {
        this.subsidaryId = this.data.subsidiaryId ? this.data.subsidiaryId : 0;
        this.clientForm = new UntypedFormGroup({});
        this.clientFormSMS = new UntypedFormGroup({});
        this.loadEmailSMSDetails();
        this.loadSMSDetails();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.itemList, this.state);

    }

    public dataStateChangeSMS(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridDataSMS = process(this.itemListSMS, this.state);

    }


    tabChange(e) {
        this.tabIndex = e.index;
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/settings/subsidiary/manage']);
    }

    loadEmailSMSDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.emailSMSAlertController + 'GetNotificationTypes';

        var params: any = { subsidaryId: this.subsidaryId, notificationMethod: NotificationMethodTypes.email };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.itemList = data.returnObject;
                            this.gridData = process(data.returnObject, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    loadSMSDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.emailSMSAlertController + 'GetNotificationTypes';

        var params: any = { subsidaryId: this.subsidaryId, notificationMethod: NotificationMethodTypes.sms };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.itemListSMS = data.returnObject;
                            this.gridDataSMS = process(data.returnObject, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }


    openDialog(subsidary?: any) {
        const dialogRef = this.emailSMSAlerthDialog.open(EmailSMSUsersDialogComponent, {
            data: { 'notifcationTypeId': subsidary['id'], 'subsidaryId': this.subsidaryId, 'notificationMethod': NotificationMethodTypes.email },
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' },
            panelClass: 'side-popup'
        });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.loadEmailSMSDetails();
            dialogRef.close(true);
        });
    }

    openDialogSms(subsidary?: any) {
        const dialogRef = this.emailSMSAlerthDialog.open(EmailSMSUsersDialogComponent, {
            data: { 'notifcationTypeId': subsidary['id'], 'subsidaryId': this.subsidaryId, 'notificationMethod': NotificationMethodTypes.sms }, width: '48%',
            height: '100%',
            position: { right: '0', top: '0' },
            panelClass: 'side-popup'
        });
        dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.loadSMSDetails();
            dialogRef.close();
        });
    }
}