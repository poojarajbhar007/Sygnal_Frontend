import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SelectableSettings } from '@progress/kendo-angular-grid';
import { CompositeFilterDescriptor, filterBy } from '@progress/kendo-data-query';
import * as _ from 'underscore';
import { AgreementHeaderPricingDetails } from 'src/app/member-portal/agreement/agreement-manage/models/agreement-header-pricing-details.model';
import { LookupDetails } from '../../../../../shared/models/lookup-model-general';
import { CalendarService } from 'src/shared/services/global/calendar.service';
import { PriceListType, PriceListTypeDetail, Unit, WeekType } from 'src/shared/constants/constant';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { DataService } from '../../../../../shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { AgreementPaymentMethod } from '../../../../../shared/constants/constant';

@Component({
    selector: 'app-agreement-price-list-dialog',
    templateUrl: './agreement-price-list-dialog.component.html',
    styleUrls: ['./agreement-price-list-dialog.component.scss']
})
export class AgreementPriceListDialogComponent implements OnInit {

    public pricingDetailForm: UntypedFormGroup;
    private formControlNames = ['noOfStaff', 'unitAmount', 'baseRate', 'agreementPaymentMethodId', 'comment'];
    public languageFileObject: any;
    public isNew: boolean = true;
    public isOneOffPrice: boolean = false;
    public supportCategories: any = [];
    public supportCategoriesModel: any = [];
    public agreementPaymentMethods: LookupDetails[];
    public currentStateId: number;
    public currentSuburbId: number;
    public currentAgreementLocationId: number;
    public currentStartDate: Date;
    public currentEndDate: Date;
    model: any = {};
    public selectedItem: any;
    public currentAgreementHeaderPricingDetails: AgreementHeaderPricingDetails;
    public selectableSettings: SelectableSettings = {
        checkboxOnly: false,
        mode: 'single',
        drag: false
    };
    public filter: CompositeFilterDescriptor;

    public agreementId = 0;
    public planDebtors = [];
    public selfDebtors = [];
    public agencyDebtors = [];
    public debtors = [];
    public showDebtor = false;

    constructor(public dialog: MatDialogRef<AgreementPriceListDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private calendar: CalendarService
        , private formsHandlerService: FormHandlerService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService) {
        this.agreementId = data.agreementId;
        this.retrieveDebtors();
    }
    ngOnInit(): void {

        if (this.isNew) {
            this.loadData();
        }
        else {
            this.initializeFormControls();
            this.setEditValues();
        }
    }

    private initializeFormControls() {
        this.pricingDetailForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'comment')
                this.pricingDetailForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }));
            else
                this.pricingDetailForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
        }, this);
        this.pricingDetailForm.addControl('debtorId', new UntypedFormControl());
    }

    loadData() {
        this.supportCategoriesModel = this.supportCategories;
        //Filter registration groups without priceListHeaders
        this.supportCategoriesModel.forEach(element => {
            if (element.registrationGroups) {
                element.registrationGroups = element.registrationGroups.filter(x => x.priceListHeaders.length != 0);                
            }
        });
    }

    retrieveDebtors() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.agreementController + 'GetDebtorsByAgreementId';
        const params: any = { agreementId: this.agreementId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.planDebtors = _.where(data.returnObject, { debtorTypeId: AgreementPaymentMethod.PlanManaged });
                        this.selfDebtors = _.where(data.returnObject, { debtorTypeId: AgreementPaymentMethod.SelfManaged });
                        this.agencyDebtors = _.where(data.returnObject, { debtorTypeId: AgreementPaymentMethod.Agency });
                        this.setDebtor(this.currentAgreementHeaderPricingDetails.agreementPaymentMethodId);
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    public filterChange(filter: CompositeFilterDescriptor): void {
        this.filter = filter;
        this.supportCategoriesModel = filterBy(this.supportCategories, filter);
        //Filter registration groups without priceListHeaders
        this.supportCategoriesModel.forEach(element => {
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {

                    if (registrationGroup.priceListHeaders.length == 0) {
                        element.registrationGroups.splice(registrationGroup);

                    }

                });
            }
        });
    }

    setEditValues() {
        this.setDebtor(this.currentAgreementHeaderPricingDetails.agreementPaymentMethodId);

        this.calculateWeekSummary(this.currentAgreementHeaderPricingDetails);

        this.pricingDetailForm.patchValue(this.currentAgreementHeaderPricingDetails);

        if (this.selectedItem.priceListTypeId === PriceListType.na) {
            this.pricingDetailForm.get('baseRate').enable();
        }
        else if (this.selectedItem.priceListTypeId === PriceListType.stateBased) {
            this.pricingDetailForm.get('baseRate').disable();
        }
        else if (this.selectedItem.priceListTypeId === PriceListType.locationBased) {
            this.pricingDetailForm.get('baseRate').disable();
        }

        
       
    }

    public showRegistrationGroups(dataItem: any, index: number): boolean {
        return dataItem.registrationGroups.length > 0;
    }

    public showpriceListHeaders(dataItem: any, index: number): boolean {
        return dataItem.priceListHeaders.length > 0;
    }

    selectItem(dataItem: any) {

        this.activateSelectedBtn(dataItem);
    }

    public activateSelectedBtn(dataItem: any) {
        dataItem.isSelected = !dataItem.isSelected;
        dataItem.btnLabel = dataItem.isSelected ? this.languageFileObject.default.App.Dashboard.AgreementList.Selected : this.languageFileObject.default.App.Dashboard.AgreementList.SelectThis;
    }

    calculatePriceDetails() {
        let unitAmount: number = this.pricingDetailForm.get('unitAmount').value;
        let baseRate: number = this.pricingDetailForm.get('baseRate').value;
        let noOfStaff: number = this.pricingDetailForm.get('noOfStaff').value;
        let duration: number = this.currentAgreementHeaderPricingDetails.duration;

        let weeklyCost: number = 0.00;
        let annualCost: number = 0.00;

        if (this.selectedItem.unitId == Unit.week || this.selectedItem.unitId == Unit.month || this.selectedItem.unitId == Unit.year || this.isOneOffPrice) {
            weeklyCost = 0.00;
            annualCost = unitAmount * baseRate * noOfStaff;
        }
        else if (this.selectedItem.unitId == Unit.each || this.selectedItem.unitId == Unit.hour || this.selectedItem.unitId == Unit.day) {
            weeklyCost = unitAmount * baseRate * noOfStaff;
            annualCost = weeklyCost * duration;
        }

        this.currentAgreementHeaderPricingDetails.weeklyCost = parseFloat(weeklyCost.toFixed(2));
        this.currentAgreementHeaderPricingDetails.annualCost = parseFloat(annualCost.toFixed(2));

    }

    saveItem() {

        if (this.isNew) {

            this.supportCategories.forEach(element => {
                if (element.registrationGroups) {
                    element.registrationGroups.forEach(registrationGroup => {

                        if (!registrationGroup.agreementHeaderPricingDetails)
                            registrationGroup.agreementHeaderPricingDetails = [];

                        if (registrationGroup.isSelected) {
                            element.isSelected = true;

                            if (registrationGroup.priceListHeaders) {
                                registrationGroup.priceListHeaders.forEach(priceListHeader => {

                                    let agHeaderPricingDetail = registrationGroup.agreementHeaderPricingDetails.find(x => x.priceListHeaderId == priceListHeader.id);

                                    if (!agHeaderPricingDetail) {

                                        let agreementHeaderPricingDetail = new AgreementHeaderPricingDetails();
                                        agreementHeaderPricingDetail.id = 0;
                                        agreementHeaderPricingDetail.isOneOffPrice = this.isOneOffPrice;
                                        agreementHeaderPricingDetail.agreementPaymentMethodId = null;
                                        agreementHeaderPricingDetail.agreementPaymentMethod = null;
                                        agreementHeaderPricingDetail.priceListHeaderId = priceListHeader.id;
                                        agreementHeaderPricingDetail.priceListHeader = priceListHeader;
                                        agreementHeaderPricingDetail.itemDescription = priceListHeader.itemDescription;
                                        agreementHeaderPricingDetail.unitAmount = 0;
                                        agreementHeaderPricingDetail.weeklyCost = 0;
                                        agreementHeaderPricingDetail.annualCost = 0;
                                        agreementHeaderPricingDetail.noOfStaff = 0;
                                        agreementHeaderPricingDetail.baseRate = 0;
                                        agreementHeaderPricingDetail.duration = 0;
                                        agreementHeaderPricingDetail.comment = "";
                                        agreementHeaderPricingDetail.ttpOption = registrationGroup.ttpOption;
                                        this.calculateWeekSummary(agreementHeaderPricingDetail);

                                        //Get latest priceListPriceHeader
                                        const now = new Date();
                                        let closest = null;
                                        let effectivePriceListPriceHeader: any = {};

                                        priceListHeader.priceListPriceHeaders.forEach(function (d) {
                                            const date = new Date(d.fromDay);

                                            if (!closest || (date <= now && (date > new Date(closest) || date > closest))) {
                                                closest = d.fromDay;
                                                effectivePriceListPriceHeader = d;
                                            }
                                        });

                                        if (priceListHeader.priceListTypeId == PriceListType.na) {
                                            agreementHeaderPricingDetail.priceListPriceHeaderDetailId = null;
                                            agreementHeaderPricingDetail.baseRate = 0;
                                        }
                                        else if (priceListHeader.priceListTypeId == PriceListType.stateBased) {

                                            if (this.currentAgreementLocationId == PriceListTypeDetail.remote) {
                                                agreementHeaderPricingDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateRemote).id : null;
                                                agreementHeaderPricingDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateRemote).unitPrice : 0;
                                            }
                                            else if (this.currentAgreementLocationId == PriceListTypeDetail.veryRemote) {
                                                agreementHeaderPricingDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateVeryRemote).id : null;
                                                agreementHeaderPricingDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateVeryRemote).unitPrice : 0;
                                            }
                                            else {
                                                agreementHeaderPricingDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.stateId == this.currentStateId).id : null;
                                                agreementHeaderPricingDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.stateId == this.currentStateId).unitPrice : 0;
                                            }
                                        }
                                        else if (priceListHeader.priceListTypeId == PriceListType.locationBased) {
                                            agreementHeaderPricingDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.agreementLocationId == this.currentAgreementLocationId).id : null;
                                            agreementHeaderPricingDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.agreementLocationId == this.currentAgreementLocationId).unitPrice : 0;
                                        }
                                        registrationGroup.agreementHeaderPricingDetails.push(agreementHeaderPricingDetail);
                                    }

                                });
                            }
                        }
                        else {
                            registrationGroup.agreementHeaderPricingDetails.length = 0;
                        }

                        registrationGroup.total = 0;

                    });
                    let categorySelected = element.registrationGroups.filter(x => x.isSelected == true).length > 0
                    element.isSelected = categorySelected;
                }
                element.total = 0;
            });
            this.dialog.close(this.supportCategories);

        }
        else {

            if (this.pricingDetailForm.valid) {
                Object.assign(this.currentAgreementHeaderPricingDetails, this.pricingDetailForm.getRawValue());
                //this.currentAgreementHeaderPricingDetails = this.pricingDetailForm.getRawValue();
                const agreementPaymentMethod = this.agreementPaymentMethods.find(x => x.value === this.currentAgreementHeaderPricingDetails.agreementPaymentMethodId);
                this.selectedItem.agreementPaymentMethod = agreementPaymentMethod;
                this.currentAgreementHeaderPricingDetails.isInvalid = false;
                this.dialog.close(this.currentAgreementHeaderPricingDetails);
            }
            else {
                this.validateAllFormFields(this.pricingDetailForm);
            }

        }
        if (this.pricingDetailForm.invalid) {
            this.formsHandlerService.scrollToError();
        }
    }

    calculateWeekSummary(agreementHeaderPricingDetail: AgreementHeaderPricingDetails) {

        agreementHeaderPricingDetail.weekSummary = this.calendar.getDaysCountSummary(this.currentStartDate, this.currentEndDate, this.currentStateId, this.currentSuburbId);
        agreementHeaderPricingDetail.duration = agreementHeaderPricingDetail.weekSummary.noOfWeeks;
    }

    validateAllFormFields(formGroup: UntypedFormGroup) {
        Object.keys(formGroup.controls).forEach(field => {
            const control = formGroup.get(field);
            if (control instanceof UntypedFormControl) {
                control.markAsTouched({ onlySelf: true });
            } else if (control instanceof UntypedFormGroup) {
                this.validateAllFormFields(control);
            }
        });
    }

    public paymentChange() {
        const paymentMethodId = this.pricingDetailForm.get('agreementPaymentMethodId').value;
        this.pricingDetailForm.get('debtorId').reset();
        this.setDebtor(paymentMethodId);
    }

    setDebtor(paymentMethodId) {
        if (AgreementPaymentMethod.Agency === paymentMethodId || AgreementPaymentMethod.PlanManaged === paymentMethodId || AgreementPaymentMethod.SelfManaged === paymentMethodId) {
            this.showDebtor = true;
            this.debtors = (AgreementPaymentMethod.PlanManaged === paymentMethodId) ? [...this.planDebtors] : (AgreementPaymentMethod.SelfManaged === paymentMethodId) ? [...this.selfDebtors] : [...this.agencyDebtors];
            this.pricingDetailForm.get('debtorId').setValidators([Validators.required]);
        }
        else {
            this.showDebtor = false;
            this.pricingDetailForm.get('debtorId').clearValidators();
        }
        this.pricingDetailForm.get('debtorId').updateValueAndValidity();
    }

    public debtorFilterChange(filter: any): void {
        const debtorList = (AgreementPaymentMethod.PlanManaged === this.pricingDetailForm.get('agreementPaymentMethodId').value) ? [...this.planDebtors] : (AgreementPaymentMethod.SelfManaged === this.pricingDetailForm.get('agreementPaymentMethodId').value) ? [...this.selfDebtors] : [...this.agencyDebtors];
        this.debtors = debtorList.filter((s) => s.name.toLowerCase().indexOf(filter.toLowerCase()) !== -1);
    }

}