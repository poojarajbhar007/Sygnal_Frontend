import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import * as _ from 'underscore';
import { ClientCreateAndEditComponent } from '../client-create-and-edit/client-create-and-edit.component';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Constants, SubsidySupplement } from 'src/shared/constants/constant';
import { ClientLoaderService } from 'src/shared/services/global/client-loader.service';
import moment from "moment";
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { ActivatedRoute } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import * as en from "../../../../../assets/i18n/en.json";
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { finalize } from 'rxjs';
import { ClientOffBoardingDialogComponent } from '../client-off-boarding-dialog/client-off-boarding-dialog.component';
@Component({
    selector: 'app-client-header',
    templateUrl: './client-header.component.html',
    styleUrls: ['./client-header.component.scss']
})
export class ClientHeaderComponent implements OnInit, OnChanges {

    @Input() clientId: number;

    @Output() getClientTypeId: EventEmitter<number> = new EventEmitter();
    @Output() objectEmitted: EventEmitter<any> = new EventEmitter<any>();
    @Output() clientEdited: EventEmitter<boolean> = new EventEmitter<any>();

    public subsidiaries = [];
    public referenceDataList = {
        homeCareSubsidyRatesLevel: [],
        dementiaCognitionAndVeteransSupplement: [],
        eachdTopUpSupplement: [],
        oxygenAndEnternalFeedingSupplements: [],
        homeCareViabilitySupplement: [],
        ariaRates: []
    };
    public clientData: any;
    public imageUrl: string = "../../../../assets/images/default-user.jpg";
    public isClientStatusChecked: boolean;
    public isLoginEnableChecked: boolean;
    public genderArr = [{ name: 'Male', value: 1 }, { name: 'Female', value: 2 }, { name: 'Others', value: 3 }, { name: 'Unknown', value: 4 }];
    public gender;
    public age: any;
    public clientCategoryName: string;
    public today = moment(new Date()).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE).split('-')
    public currentYear = this.today[0];
    public isClientEdited: boolean = false;
    public clientCategory = [];
    public clientTypesArray = [];
    public genders = [];
    public maritalStatuses = [];
    public isViewAllClient: boolean = false;
    public languageFileObject;
    public isAllowToChangeStatus:boolean = false;
    public offBoardingDate;

    constructor(
        private dialog: MatDialog,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private permissionsService: NgxPermissionsService,
        private clientLoaderService: ClientLoaderService,
        private route: ActivatedRoute,
        public blockUIService : UILoaderService
    ) {
        this.languageFileObject = en;
        if (this.clientLoaderService.subsVar == undefined) {
            this.clientLoaderService.subsVar = this.clientLoaderService.
                invokeClientHeaderFunction.subscribe((name: string) => {
                    this.getClientDetails();
                });
        }
    }
    emitObject(clientData: any) {
        this.objectEmitted.emit(clientData);
    }
    ngOnInit(): void {
        this.isViewAllClient = this.permissionsService.getPermission(PermissionList.ViewAllClient) ? true : false;
        this.isAllowToChangeStatus =this.permissionsService.getPermission(PermissionList.ClientStatusChange) ? true : false;
        this.getReferenceData();
        this.getClientDetails();
    }
    
    ngOnChanges(changes: SimpleChanges): void {
        if(this.isClientEdited){
            this.getClientDetails();
            this.isClientEdited = !changes.currentValue;
        }
    }

    openDialogClientCreateAndEdit(): void {
        const dialogRef = this.dialog.open(ClientCreateAndEditComponent, {
            data: {
                title: "Edit Client",
                clientId: Number(this.clientId),
                clientTypeId: this.clientData.clientTypeId,
                subsidiaries: this.subsidiaries,
                referenceDataList: this.referenceDataList,
                clientCategories:this.clientCategory,
                clientTypes:this.clientTypesArray,
                genders: this.genders,
                maritalStatuses: this.maritalStatuses
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            disableClose: true,
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (!result) {
                this.clientEdited.emit(true);
            }
            this.getClientDetails();
        });
    }

    public getClientDetails() {
        const url: string = this.configs.clientController + this.configs.getClientDetailsByClientId;
        var clientId: number = this.clientId;
        this.dataService.getAllByGet<any>(url, { clientId })
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientData = data.returnObject;
                        if (this.clientData.imageUrl != null) {
                            this.imageUrl = this.clientData.imageUrl;
                        }
                        this.isClientStatusChecked = this.clientData.clientStatus;
                        this.isLoginEnableChecked = this.clientData.loginEnable;
                        const clientData = {
                            userId: this.clientData.userId,
                            clientType: this.clientData.clientType,
                            clientFullName: this.clientData.firstName + " " + this.clientData.lastName,
                            clientTypeId: this.clientData.clientTypeId,
                            imageUrl: this.clientData.imageUrl,
                            clientStatus : this.clientData.clientStatus,
                            assignedSubsidiaryId :this.clientData.assignedSubsidiaries
                        };
                        this.getClientTypeId.emit(this.clientData.clientTypeId);
                        this.emitObject(clientData);
                        this.gender = this.clientData.genderId > 0 ? this.genderArr.filter(elm => elm.value == this.clientData.genderId) : 'N/A';
                        this.age = this.clientData.dateOfBirth ? (parseInt(this.currentYear) - parseInt(moment(this.clientData.dateOfBirth).format('YYYY'))) : 'N/A';
                        this.clientCategoryName = this.clientData.categoryName;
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

    showConfirmationDialog(event) {
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: event.source.checked ? this.languageFileObject.default.App.Dashboard.ClientHeader.ConfirmationPopupMessage.UpdateMessage : this.languageFileObject.default.App.Dashboard.ClientHeader.ConfirmationPopupMessage.DeactivateMessage,
                alertMsg: event.source.checked ? this.languageFileObject.default.App.Dashboard.ClientManage.AlertMsg : "",
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result === true) {
                if (event.checked) {
                    this.updateClientDetails();
                }
                else {
                    this.openOffBoardingDialog();
                }
            }
            else {
                event.source.checked = !event.source.checked;
            }
        });
    }

    public toggleClientStatus(event) {
        this.isClientStatusChecked = event.checked;
        this.showConfirmationDialog(event);
    }

    public toggleIsLoginEnabled(event) {
        this.isLoginEnableChecked = event.checked;
        this.showConfirmationDialog(event);
    }

    public updateClientDetails() {
        this.blockUIService.startBlockUILoader();
        const url: string = this.configs.clientController + this.configs.updateClientDetails;
        var object: any = { id: this.clientId, clientStatus: this.isClientStatusChecked, loginEnable: this.isLoginEnableChecked, offboardingDate: this.isClientStatusChecked ? null : this.offBoardingDate };
        this.dataService.add<any>(url, object)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.isClientStatusChecked = data.returnObject.clientStatus;
                        this.isLoginEnableChecked = data.returnObject.loginEnable;
                        this.getClientDetails();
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

    getReferenceData(): void {
        var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (referenceData && referenceData !== null) {
            this.subsidiaries = this.isViewAllClient ? _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUBSIDIARIES }) as IReferenceData[]): _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[]);
            this.clientTypesArray = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CLIENT_TYPES }) as IReferenceData[]);
            this.clientCategory = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CLIENT_CATEGORY }) as IReferenceData[]);
            this.genders = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.GENDER }) as IReferenceData[]);
            this.maritalStatuses = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.MARITAL_STATUS }) as IReferenceData[]);
            const result = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUPPLEMENT_DETAILS }) as IReferenceData[]);
            this.mapReferenceData(result);
        }
    }

    mapReferenceData(data) {
        this.referenceDataList.homeCareSubsidyRatesLevel = data.filter(val => val.groupCode === SubsidySupplement.HomeCareSubsidyRatesLevel);
        this.referenceDataList.dementiaCognitionAndVeteransSupplement = data.filter(val => val.groupCode === SubsidySupplement.DementiaCognitionAndVeteransSupplement);
        this.referenceDataList.eachdTopUpSupplement = data.filter(val => val.groupCode === SubsidySupplement.EACHDTopUpSupplement);
        this.referenceDataList.oxygenAndEnternalFeedingSupplements = data.filter(val => val.groupCode === SubsidySupplement.OxygenAndEnternalFeedingSupplements);
        this.referenceDataList.homeCareViabilitySupplement = data.filter(val => val.groupCode === SubsidySupplement.HomeCareViabilitySupplement);
        this.referenceDataList.ariaRates = data.filter(val => val.groupCode === SubsidySupplement.ARIARates);
    }

    openOffBoardingDialog() {
        const dialogRef = this.dialog.open(ClientOffBoardingDialogComponent, {
            width: '40%',
            maxWidth: '500px',
            height: 'auto',
            panelClass: 'client-offboarding-dialog',
            data: {
                clientName: this.clientData.firstName + ' ' + this.clientData.lastName,
                clientId: this.clientData.id,
                onboardingDate: this.clientData.onboardingDate,
                offboardingDate: this.clientData.offboardingDate
            }
        });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                this.offBoardingDate =  moment(result).utcOffset(0, true).format(); 
                this.updateClientDetails();
                dialogRef.close();
            }
            else if (!result) {
                this.isClientStatusChecked = !this.isClientStatusChecked;
            }
        });
    }
}
