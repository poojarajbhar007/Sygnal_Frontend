import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { finalize } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { AgreementFormsSelectionDialogComponent } from './agreeement-forms-selection-dialog/agreeement-forms-selection-dialog.component';
import { ReviewStatus } from './constants';
import { constants } from 'zlib';
import { FormListViewComponent } from '../../components/form-list-view/form-list-view.component';
import { Constant, FormCategoryType } from '../../../../shared/constants/constant';

@Component({
    selector: 'app-agreement-forms-register-list',
    templateUrl: './agreement-forms-register-list.component.html',
    styleUrls: ['./agreement-forms-register-list.component.scss']
})
export class AgreementFormRegisterComponent implements OnInit {

    public gridData: GridDataResult;
    public userId: number;
    private agreementId: number;
    public formTypes: any;

    private agreementFormDetails: any[];
    readonly reviewStatus: typeof ReviewStatus = ReviewStatus;
    public reviewStatusTypes: any[] = [{ name: 'Pending', reviewStatus: 0 }, { name: 'Review Not Required', reviewStatus: 3 }, { name: 'Reviewed', reviewStatus: 1 }];

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    constructor(private router: Router, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
        public _paginationService: PaginationConfigService, private route: ActivatedRoute, private confirmationDialog: MatDialog) {

        this.getParamData();
        this.intializeComponents();
        this.getFormsForAgreement(this.agreementId);


    }

    ngOnInit(): void {
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters.map(f => (f['field'] === "createDate" ? f['operator'] = "eq" : f['operator'] = f['operator']));
        this.state.filter.filters.map(f => (f['field'] === "completedDate" ? f['operator'] = "eq" : f['operator'] = f['operator']));
        this.state.filter.filters.map(f => (f['field'] === "originalFormReviewDueDate" ? f['operator'] = "eq" : f['operator'] = f['operator']));
        this.gridData = process(this.agreementFormDetails, this.state);
    }

    public navigateToLink(agreementForTypeId: number, originalFormId?: number, id?: string, formAnswerDetailsId?: number) {
        //if (id !== null) {
        //    this.router.navigate(['./dashboard/agreement/agreement-form', { agreementId: this.agreementId, userId: this.userId, formId: agreementForTypeId,agreementFormId: id, formAnswerId: formAnswerDetailsId, originalAgreementFormId: originalFormId }]);
        //}
        //else {
        //    this.router.navigate(['./dashboard/agreement/agreement-form', { agreementId: this.agreementId, userId: this.userId, formId: agreementForTypeId }]);
        //}

        id = (id === undefined || id === null) ? '' : id;
        formAnswerDetailsId = (formAnswerDetailsId === undefined || formAnswerDetailsId === null) ? 0 : formAnswerDetailsId;
        originalFormId = (originalFormId === undefined || originalFormId === null) ? 0 : originalFormId;
        this.router.navigate(['./dashboard/agreement/agreement-form', this.agreementId, this.userId, agreementForTypeId, id, formAnswerDetailsId, originalFormId]);
    }

    public expandDetailGrid(): boolean {
        return true;
    }

    conditionalReviewTemplateDisplay(dataItem: any) {
        return dataItem.agreementFormReviewDetails && dataItem.agreementFormReviewDetails.length > 0;
    }

    navigateToPreviousStage() {
        this.router.navigate(['./dashboard/agreement/manage', { id: this.agreementId, userId: this.userId }]);
    }

    getParamData() {

        this.route.params.subscribe(params => {
            this.agreementId = params['agreementId'];
            this.userId = params['userId'];
        })
    }

    intializeComponents() {

        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;

    }

    onItemClick(event: any) {

        this.navigateToLink(Number(event.value));

    }

    getFormsForAgreement(agreementId) {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + 'GetFormsForAgreement';
        const params: any = {
            "agreementHeaderId": agreementId
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {

                    if (!data.isError) {
                        this.agreementFormDetails = data.returnObject.agreementFormRegisterGridResults;
                        this.agreementFormDetails.forEach((d) => {
                            if (d.createDate) {
                                d.createDate = new Date(d.createDate);
                                d.createDate.setHours(0, 0, 0, 0)
                            }
                            if (d.completedDate) {
                                d.completedDate = new Date(d.completedDate);
                                d.completedDate.setHours(0, 0, 0, 0)
                            }
                            if (d.originalFormReviewDueDate) {
                                d.originalFormReviewDueDate = new Date(d.originalFormReviewDueDate);
                                d.originalFormReviewDueDate.setHours(0, 0, 0, 0)
                            }
                        });
                        this.gridData = process(this.agreementFormDetails, this.state);
                        //this.bindFormTypes();
                        this.formTypes = data.returnObject.referenceData;
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

    openAgreementFormsDialog() {

        const dialogRef = this.confirmationDialog.open(FormListViewComponent, { 
            width: '800px',
            height: '100%',
            position: { right: '0', top: '0' }
        });
        dialogRef.componentInstance.formCategoryId = FormCategoryType.AgreementForms;
        dialogRef.disableClose = true;
        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {
                if (result.id > 0) {

                    this.navigateToLink(Number(result.id));
                }
            }


        });
    }
}
