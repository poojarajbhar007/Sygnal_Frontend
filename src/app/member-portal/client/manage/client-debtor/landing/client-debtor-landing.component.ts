import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { AgreementPaymentMethod, GlobalFilters } from '../../../../../../shared/constants/constant';
import { IReferenceData, ReferenceDataTypes } from '../../../../../../shared/models/reference-data.model';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { MatDialog } from '@angular/material/dialog';
import { ClientSearchDialogComponent } from '../client-search-dialog/client-search-dialog.component';
import { ConfirmationDialogComponent } from '../../../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { DebtorCreateComponent } from 'src/app/member-portal/administrator/debtor/create/debtor-create.component';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';

@Component({
    selector: 'client-debtor-landing-component',
    templateUrl: './client-debtor-landing.component.html'
})

export class ClientDebtorLandingComponent implements OnInit {

    @Input() debtorTypes: any;
    @Input() clientType: number;
    @Input() clientData: any;
    public debtorType: typeof AgreementPaymentMethod = AgreementPaymentMethod;

    public gridData: GridDataResult;
    public state: State = {
        skip: 0, take: 10
    };
    public paginationConfig: PagerSettings;
    private data = [];
    public formStatus = [{ name: 'Active', isActive: true }, { name: 'Inactive', isActive: false }];
    public clientId: number;
    public globalSearchPlaceholder = '';
    public filteredGridData: GridDataResult;
    @Output() isClientEdited: EventEmitter<boolean> = new EventEmitter<any>();

    private languageFileObject: any;

    constructor(private route: ActivatedRoute
        , private router: Router
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private clientSearchDialog: MatDialog
        , private confirmationDialog: MatDialog
        , private globalSharedService: GlobalSharedService
        , private dialog: MatDialog) {
        this.languageFileObject = configService.languageFileObject;
        this.state = paginationService.state;
        this.paginationConfig = this.paginationService.updatePagination();
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
    }

    ngOnInit(): void {
        this.debtorTypes.map(a => a.debtorTypeId = Number(a.value));
        this.retrieve();
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.DebtorLanding.join(', ');
    }

    retrieve() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.debtorController + 'GetDebtorsByClientId';
        const params: any = { clientId: this.clientId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject;
                        this.gridData = process(this.data, this.state);
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.data, this.state);
    }

    navigate(debtorTypeId, id = 0, isView = true) {
        const dialogRef = this.dialog.open(DebtorCreateComponent, {
            data: {
                title: "Edit Billing Contact",
                formHeaderId: 25,
                formHeaderAnswersId: 0,
                id: id,
                debtorTypes: this.debtorTypes,
                clientId: this.clientId,
                debtorTypeId: debtorTypeId,
                isView: isView,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: ['side-popup','responsive-dialog'],
            position: { right: '0', top: '0' }
        });
        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.retrieve();
                this.globalSharedService.initClientEdited(true);
                this.isClientEdited.emit(true)
            }
        });
    }

    openDialogCreateDebtor(debtorType?:any): void {
        const dialogRef = this.dialog.open(DebtorCreateComponent, {
            data: {
                title: "Create Billing Contact",
                formHeaderId: 25,
                formHeaderAnswersId: 0,
                debtorTypes: this.debtorTypes,
                clientId: this.clientId,
                debtorTypeId: debtorType,
                submitCallback: (result) => this.postUpdateAction(result)

            },
            width: '48%',
            height: '100%',
            panelClass: ['side-popup','responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.retrieve();
                this.globalSharedService.initClientEdited(true);
                this.isClientEdited.emit(true)
            }
        });
    }

    public toggleDefault(event: any, dataItem: any) {
                let params: any = {
                    clientId: this.clientId,
                    debtorId: dataItem.id
                }
                const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                    data: {
                        message: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DefaultConfirmationPopupMessage,
                        buttonOne: "Confirm",
                        buttonTwo: "Cancel"
                    },
                });

                dialogRef.afterClosed().toPromise().then((result) => {
                    if (result === true) {
                        this.blockUIService.startBlockUILoader();
                        const actionUrl = this.configService.debtorController + this.configService.saveDefaultClientDebtor;
                        this._dataService
                            .getAllByPost<any>(actionUrl, params)
                            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                            .subscribe(
                                (data) => {
                                    if (data != null) {
                                        if (!data.isError) {
                                            this.notificationService.sucess();                                       
                                            this.retrieve();
                                        }
                                    } else {
                                        this.notificationService.error(null);
                                    }
                                },
                                (error) => {
                                    this.notificationService.error(null);
                                }
                            );
                    } else {
                        event.source.checked = !event.source.checked;
                    }
                });
 
    }

    postUpdateAction(result: any) {
        throw new Error('Method not implemented.');
    }

    removeConfirmation(debtor) {
        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DebtorDeleteConfirmationDialog.Message,
            buttonOne: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DebtorDeleteConfirmationDialog.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.DebtorDeleteConfirmationDialog.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.removeDebtor(debtor); } });
    }

    removeDebtor(debtor) {
        const model = { 'clientId': this.clientId, 'debtorId': debtor.id, 'isDefault': debtor.isDefault };
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.debtorController + 'InactiveDebtorClient';
        this._dataService.add<any>(actionUrl, model)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const notificationData = {
                            customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Title.SuccessfullyRetired,
                            title: ''
                          };
                        this.notificationService.sucess(notificationData);
                        this.retrieve();
                        this.globalSharedService.initClientEdited(true);
                        this.isClientEdited.emit(true)
                    }
                    else { this.notificationService.error(null); }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    openDialog() {
        const dialogRef = this.clientSearchDialog.open(ClientSearchDialogComponent, {
            data: { 'clientId': this.clientId },
            width: '800px',
            height: '100%',
            panelClass: ['responsive-dialog', 'side-popup'],
            position: { right: '0', top: '0' }
        });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.retrieve();
            dialogRef.close();
            this.globalSharedService.initClientEdited(true);
            this.isClientEdited.emit(true)
        });
    }

    onSearchText(event: any) {
        var searchTerm = event.target.value;
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (!searchTerm || searchTerm.length < 1) {
            this.gridData = process(this.data, this.state);
        } else {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "code",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "name",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "email",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "debtorTypeName",
                    value: searchTerm,
                    operator: "contains"
                }
            ];
            this.gridData = process(this.data, this.state);
        }
    }

}