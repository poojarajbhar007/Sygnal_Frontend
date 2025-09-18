import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { CompositeFilterDescriptor } from '@progress/kendo-data-query';
import { Configuration } from 'src/shared/utilities/configuration';
import { LookupDetails } from '../../../../shared/models/lookup-model-general';
import { AgreementHeaderPricingDetails } from '../../agreement/agreement-manage/models/agreement-header-pricing-details.model';
import { AgreementPriceListDialogComponent } from './agreement-price-list-dialog/agreement-price-list-dialog.component';
import * as _ from 'underscore';
import * as _lodash from 'lodash';

@Component({
    selector: 'app-agreement-price-list',
    templateUrl: './agreement-price-list.component.html',
    styleUrls: ['./agreement-price-list.component.scss']
})
export class AgreementPriceListComponent implements OnInit {

    @Input('formGroup') manageAgreementForm: UntypedFormGroup;
    @Input() inputParams: Array<any>;

    pricingGridModel: any[];
    supportCategoryModel: any = [];
    supportCategoryOneOffModel: any[];
    supportCategories: any = [];
    public filter: CompositeFilterDescriptor;

    agreementId: number;
    isEditView: boolean = false;
    public agreementPaymentMethods: LookupDetails[];
    public isTtpFilterOptions: LookupDetails[] = [{ name: "Both", value: 0 }, { name: "Show", value: 1 }, { name: "Hide", value: 2 }];
    public aggregates: any[] = [{ field: 'annualCost', aggregate: 'sum' }];
    public total: any = {};

    public formGroup: UntypedFormGroup;
    private editedRowIndex: number;

    private languageFileObject: any;

    constructor(public dialog: MatDialog, private configService: Configuration) {
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {

        this.setInitialValues();
        this.bindEvents();
    }

    setInitialValues() {
        this.agreementPaymentMethods = this.manageAgreementForm.get('agreementPaymentMethods').value;
        this.agreementId = this.manageAgreementForm.get('agreementId').value;
        this.pricingGridModel = this.manageAgreementForm.get('pricingGridModel').value;
        this.supportCategoryModel = this.manageAgreementForm.get('supportCategoryModel').value;
        this.supportCategoryOneOffModel = this.manageAgreementForm.get('supportCategoryOneOffModel').value;


        this.supportCategories = this.manageAgreementForm.get('supportCategories').value;
        //this.pricingGridData = process(this.pricingGridModel, this.state);
        //this.total = aggregateBy(this.pricingGridModel, this.aggregates);
    }

    bindEvents() {
        this.manageAgreementForm.get('isEditView').valueChanges.subscribe(
            val => { this.isEditView = val });
        this.manageAgreementForm.get('pricingGridModel').valueChanges.subscribe(
            val => {
                this.pricingGridModel = val;
            });
        this.manageAgreementForm.get('supportCategoryModel').valueChanges.subscribe(
            val => {
                this.supportCategoryModel = val;
            });
        this.manageAgreementForm.get('supportCategoryOneOffModel').valueChanges.subscribe(
            val => {
                this.supportCategoryOneOffModel = val;
            });
        
        this.manageAgreementForm.get('supportCategories').valueChanges.subscribe(
            val => {
                this.supportCategories = val;
            });
    }

    public showRegistrationGroups(dataItem: any, index: number): boolean {
        return dataItem.registrationGroups.length > 0;
    }

    public showAgreementHeaderPricingDetails(dataItem: any, index: number): boolean {
        return dataItem.agreementHeaderPricingDetails && dataItem.agreementHeaderPricingDetails.length > 0;
    }

    public getPaymentMethod(id: number): any {
        return this.agreementPaymentMethods.find(x => x.value === id);
    }

    ttpOption(dataItem, value) {

        //Both
        dataItem.agreementHeaderPricingDetails.forEach(element => {
            element.hideTtp = false;
            element.ttpOption = value;
        });

        if (value == 1) { // Show

            dataItem.agreementHeaderPricingDetails.filter(x => x.priceListHeader.isTtp == false).forEach(element => {
                element.hideTtp = true;
            });
        }
        else if (value == 2) { // Hide

            dataItem.agreementHeaderPricingDetails.filter(x => x.priceListHeader.isTtp == true).forEach(element => {
                element.hideTtp = true;
            });
        }

    }

    public rowCallback = (args) => ({
        'hide-row': args.dataItem.hideTtp
    });

    public addPriceDetailHandler({ sender }) {
        this.openPriceListDialog(true, null);
    }

    openPriceListDialog(isNew: boolean, dataItem: AgreementHeaderPricingDetails) {
        const dialogRef = this.dialog.open(AgreementPriceListDialogComponent, { disableClose: true, data: { 'agreementId': this.agreementId } });
        if (!isNew) {
            dialogRef.componentInstance.selectedItem = dataItem.priceListHeader;
            dialogRef.componentInstance.currentAgreementHeaderPricingDetails = _lodash.cloneDeep(dataItem);
        }
        dialogRef.componentInstance.languageFileObject = this.languageFileObject;
        dialogRef.componentInstance.isNew = isNew;
        dialogRef.componentInstance.isOneOffPrice = this.inputParams['isOneOffPriceList'] == true;
        dialogRef.componentInstance.supportCategories = this.inputParams['isOneOffPriceList'] ? this.getSupportCategorySelectionOneOffPriceList() : this.getSupportCategorySelectionPriceList();
        dialogRef.componentInstance.agreementPaymentMethods = this.agreementPaymentMethods;
        dialogRef.componentInstance.currentStateId = this.manageAgreementForm.get('statesId').value;
        dialogRef.componentInstance.currentAgreementLocationId = this.manageAgreementForm.get('agreementLocationId').value;
        dialogRef.componentInstance.currentStartDate = this.manageAgreementForm.get('startDate').value;
        dialogRef.componentInstance.currentEndDate = this.manageAgreementForm.get('endDate').value;
        dialogRef.componentInstance.currentSuburbId = this.manageAgreementForm.get('suburbId').value;

        dialogRef.afterClosed().subscribe(result => {

            if (result !== true) {

                if (isNew) {

                    let supportCategories = result;

                    supportCategories.forEach(element => {
                        if (element.registrationGroups) {
                            element.registrationGroups.forEach(registrationGroup => {
                                if (registrationGroup.agreementHeaderPricingDetails) {
                                    registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {
                                        agHeaderPricingDetail.agreementHeaderId = typeof this.agreementId == "number" ? this.agreementId : parseInt(this.agreementId);
                                    })
                                }
                            })
                        }
                    });

                    if (this.inputParams['isOneOffPriceList']) {
                        //Set supportCategoryOneOffModel to update grid
                        this.supportCategoryOneOffModel = supportCategories ? supportCategories.filter(x => x.isSelected == true) : [];
                        this.updateAgreementHeaderPricingDetails();
                        this.calculateOneOffPriceTotals();
                    }
                    else {
                        //Set supportCategoryModel to update grid
                        this.supportCategoryModel = supportCategories ? supportCategories.filter(x => x.isSelected == true) : [];
                        this.updateAgreementHeaderPricingDetails();
                        this.calculatePriceTotals();
                    }


                }
                else {
                    Object.assign(dataItem, result);
                    if (this.inputParams['isOneOffPriceList']) {
                        this.calculateOneOffPriceTotals();
                    }
                    else {
                        this.calculatePriceTotals();
                    }
                }
            }

        });
    }

    updateAgreementHeaderPricingDetails() {

        this.pricingGridModel.length = 0;

        if (this.supportCategoryModel) {
            this.supportCategoryModel.forEach(element => {
                element.registrationGroups = element.registrationGroups.filter(y => y.isSelected == true);
                if (element.registrationGroups) {
                    element.registrationGroups.forEach(registrationGroup => {

                        if (registrationGroup.agreementHeaderPricingDetails) {
                            registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {

                                agHeaderPricingDetail.hideTtp = agHeaderPricingDetail.ttpOption == 0 ? false : (agHeaderPricingDetail.ttpOption == 1 && agHeaderPricingDetail.priceListHeader.isTtp == false ? true : (agHeaderPricingDetail.ttpOption == 2 && agHeaderPricingDetail.priceListHeader.isTtp == true ? true : false));
                                this.pricingGridModel.push(agHeaderPricingDetail);

                            });
                            registrationGroup.agreementHeaderPricingDetails = _.sortBy(registrationGroup.agreementHeaderPricingDetails, (obj) => obj.priceListHeader.itemNumber);

                        }
                    });
                }
            });
        }

        if (this.supportCategoryOneOffModel) {
            this.supportCategoryOneOffModel.forEach(element => {
                element.registrationGroups = element.registrationGroups.filter(y => y.isSelected == true);
                if (element.registrationGroups) {
                    element.registrationGroups.forEach(registrationGroup => {

                        if (registrationGroup.agreementHeaderPricingDetails) {
                            registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {

                                agHeaderPricingDetail.hideTtp = agHeaderPricingDetail.ttpOption == 0 ? false : (agHeaderPricingDetail.ttpOption == 1 && agHeaderPricingDetail.priceListHeader.isTtp == false ? true : (agHeaderPricingDetail.ttpOption == 2 && agHeaderPricingDetail.priceListHeader.isTtp == true ? true : false));
                                this.pricingGridModel.push(agHeaderPricingDetail);

                            });
                            registrationGroup.agreementHeaderPricingDetails = _.sortBy(registrationGroup.agreementHeaderPricingDetails, (obj) => obj.priceListHeader.itemNumber);

                        }
                    });
                }
            });
        }

    }

    getSupportCategorySelectionPriceList() {
        let supportCategoryModelSelection = _lodash.cloneDeep(this.supportCategories);

        // Map any exsisting selected supportCategory
        supportCategoryModelSelection.forEach(supportCategory => {

            if (supportCategory.registrationGroups) {
                supportCategory.registrationGroups.forEach(registrationGroup => {
                    if (this.supportCategoryModel.find(x => x.id == supportCategory.id) && this.supportCategoryModel.find(x => x.id == supportCategory.id).registrationGroups.find(x => x.id == registrationGroup.id)) {

                        registrationGroup.agreementHeaderPricingDetails = this.supportCategoryModel.find(x => x.id == supportCategory.id).registrationGroups.find(x => x.id == registrationGroup.id).agreementHeaderPricingDetails;
                        supportCategory.isSelected = true;
                        registrationGroup.isSelected = true;
                        registrationGroup.btnLabel = this.languageFileObject.default.App.Dashboard.AgreementList.Selected;
                    }
                })
            }
        });

        return supportCategoryModelSelection;
    }

    getSupportCategorySelectionOneOffPriceList() {
        let supportCategoryModelOneOffSelection = _lodash.cloneDeep(this.supportCategories);

        // Map any exsisting selected supportCategory
        supportCategoryModelOneOffSelection.forEach(supportCategory => {

            if (supportCategory.registrationGroups) {
                supportCategory.registrationGroups.forEach(registrationGroup => {
                    if (this.supportCategoryOneOffModel.find(x => x.id == supportCategory.id) && this.supportCategoryOneOffModel.find(x => x.id == supportCategory.id).registrationGroups.find(x => x.id == registrationGroup.id)) {

                        registrationGroup.agreementHeaderPricingDetails = this.supportCategoryOneOffModel.find(x => x.id == supportCategory.id).registrationGroups.find(x => x.id == registrationGroup.id).agreementHeaderPricingDetails;
                        supportCategory.isSelected = true;
                        registrationGroup.isSelected = true;
                        registrationGroup.btnLabel = this.languageFileObject.default.App.Dashboard.AgreementList.Selected;
                    }
                })
            }
        });

        return supportCategoryModelOneOffSelection;
    }

    public editHandler({ sender, rowIndex, dataItem }) {

        this.openPriceListDialog(false, dataItem);
    }

    calculatePriceTotals() {

        this.supportCategoryModel.forEach(element => {
            element.isInvalid = false;
            element.total = 0.00;
            element.oneOffTotal = 0.00;
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {
                    registrationGroup.isInvalid = false;
                    registrationGroup.total = 0.00;
                    registrationGroup.oneOffTotal = 0.00;
                    if (registrationGroup.agreementHeaderPricingDetails) {
                        registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {
                            registrationGroup.total = registrationGroup.total + agHeaderPricingDetail.annualCost;
                        });
                    }

                    element.total = element.total + registrationGroup.total;

                });
            }

        });
        this.manageAgreementForm.get('supportCategoryModel').patchValue(this.supportCategoryModel);

    }

    calculateOneOffPriceTotals() {

        this.supportCategoryOneOffModel.forEach(element => {
            element.isInvalid = false;
            element.total = 0.00;
            element.oneOffTotal = 0.00;
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {
                    registrationGroup.isInvalid = false;
                    registrationGroup.total = 0.00;
                    registrationGroup.oneOffTotal = 0.00;
                    if (registrationGroup.agreementHeaderPricingDetails) {
                        registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {
                            registrationGroup.oneOffTotal = registrationGroup.oneOffTotal + agHeaderPricingDetail.annualCost;
                        });
                    }

                    element.oneOffTotal = element.oneOffTotal + registrationGroup.oneOffTotal;

                });
            }

        });
        this.manageAgreementForm.get('supportCategoryOneOffModel').patchValue(this.supportCategoryOneOffModel);
    }

}
