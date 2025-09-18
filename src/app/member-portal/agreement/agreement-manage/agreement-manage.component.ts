import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import * as _ from 'underscore';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from 'src/shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { AgreementHeader } from './models/agreement-header.model';
import { MatSelectChange } from '@angular/material/select';
import { AgreementStatus } from './models/agreement-status.model';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { LookupDetails } from '../../../../shared/models/lookup-model-general';
import { User } from '../../../../shared/models/user-model-general';
import { AgreementStatusType, ClientTypes, DateFormat, PriceListType, PriceListTypeDetail, Unit } from '../../../../shared/constants/constant';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { CalendarService } from 'src/shared/services/global/calendar.service';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { adjustDateForTimeOffset } from 'src/shared/utilities/helpers/date-helper';
import { DateAdapter } from '@angular/material/core';
import { ConfirmationDialogComponent } from "../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import * as _lodash from 'lodash';


@Component({
    selector: 'app-agreement-manage',
    templateUrl: './agreement-manage.component.html',
    styleUrls: ['./agreement-manage.component.scss']
})
export class AgreementManageComponent implements OnInit {

    public manageAgreementForm: UntypedFormGroup;
    public clientTypes: LookupDetails[];
    public agreementLocations: LookupDetails[];
    public states: LookupDetails[];
    public agreementPaymentMethods: LookupDetails[];
    private languageFileObject: any;
    agreementId: number;
    userId: number;
    isEditView: boolean = false;
    isNdis: boolean = false;
    isCdc: boolean = false;
    private formControlNames = ['clientTypeId', 'ndis', 'agreementLocationId', 'agreementStatus', 'statesId', 'startDate', 'endDate'];
    currentAgreement: AgreementHeader = new AgreementHeader();
    summaryIndicator: any[];
    isGeneralConsentRequired: boolean = true;
    generalConsentRequiredDisabled: boolean = false;
    priceListHeaders: any;
    formHeaderId: number = 0;
    formHeader: any;
    formHeaderAnswersId: number = 0;
    isSaveClicked = false;

    pricingGridModel: any[];
    generalGridModel: any[];
    summaryTableGridModel: any[];
    supportCategories: any[];
    supportCategoryModel: any[];
    supportCategoryOneOffModel: any[];

    public clientHeaderObj = {};

    loggedInUser: string;
    minEndDate: Date;
    currentClientName: string;
    ndisNumber: string;

    suburbs = [];
    allSuburbs = [];

    public aggregates: any[] = [{ field: 'annualCost', aggregate: 'sum' }];

    constructor(private _dataService: DataService,
        private route: ActivatedRoute,
        private router: Router,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public dialog: MatDialog,
        private formHandlerService: FormHandlerService,
        private calendar: CalendarService,
        private dateAdapter: DateAdapter<Date>,
        private dialogComponent: MatDialog) {
        this.route.params.subscribe(params => { this.userId = params['userId']; });
        this.languageFileObject = this.configService.languageFileObject;
        this.dateAdapter.setLocale(DateFormat);
    }

    ngOnInit(): void {

        this.initializeFormControls();

        this.currentAgreement.user = new User();
        this.currentAgreement.agreementStatus = new AgreementStatus();
        this.route.params.subscribe(params => {
            this.agreementId = params['id'];
            this.manageAgreementForm.get('agreementId').patchValue(this.agreementId);
            const userId = params['userId'];
            this.userId = this.currentAgreement.userId = typeof userId == "number" ? userId : parseInt(userId);
        })

        this.getReferenceData();

        if (this.agreementId) {
            this.getAgreement();
            this.getPriceListHeaders();
        } else {
            this.getNdisNumnber(this.userId);
        }
        this.getSummaryIndicator();

    }


    getReferenceData() {
        var seekingSupportRefData = this.route.snapshot.data['referenceData']['returnObject'];
        if (seekingSupportRefData && seekingSupportRefData !== null) {
            this.clientTypes = _.sortBy(_.where(seekingSupportRefData, { typeId: ReferenceDataTypes.CLIENT_TYPES, isDefault: true }) as IReferenceData[], 'name');
            this.agreementLocations = _.sortBy(_.where(seekingSupportRefData, { typeId: ReferenceDataTypes.AGREEMENT_LOCATIONS }) as IReferenceData[], 'name');
            this.states = _.sortBy(_.where(seekingSupportRefData, { typeId: ReferenceDataTypes.STATES }) as IReferenceData[], 'name');
            this.agreementPaymentMethods = _.sortBy(_.where(seekingSupportRefData, { typeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS }) as IReferenceData[], 'name');

            for (let item of this.agreementPaymentMethods) {
                item.value = typeof item.value == "number" ? item.value : parseInt(item.value);
            }
            this.manageAgreementForm.get('agreementPaymentMethods').patchValue(this.agreementPaymentMethods);

        }
    }

    private initializeFormControls() {
        this.manageAgreementForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            this.manageAgreementForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
        }, this);

        this.manageAgreementForm.addControl('pricingGridModel', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('generalGridModel', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('supportCategoryModel', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('supportCategoryOneOffModel', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('supportCategories', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('summaryTableGridModel', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('calendarEvents', new UntypedFormControl([]));
        this.manageAgreementForm.addControl('isEditView', new UntypedFormControl(this.isEditView));
        this.manageAgreementForm.addControl('agreementId', new UntypedFormControl(this.agreementId));
        this.manageAgreementForm.addControl('agreementPaymentMethods', new UntypedFormControl(this.agreementPaymentMethods));
        this.manageAgreementForm.addControl('suburbId', new UntypedFormControl());

        this.enableControlls(this.agreementId ? false : true);

    }

    getSummaryIndicator() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getSummaryIndicator;
        const params: any = {
            "agreementHeaderId": this.agreementId ? this.agreementId : 0,
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.summaryIndicator = data.returnObject;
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

    getGetFormHeader() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getFormHeader;
        const params: any = {
            "agreementHeaderId": this.agreementId ? this.agreementId : 0,
            "formCategoryId": 2 //Ndis
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.formHeader = data.returnObject;
                        this.formHeaderId = data.returnObject.id;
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

    saveAgreement() {

        const model = this.manageAgreementForm.getRawValue();
        this.isSaveClicked = true;
        if (this.manageAgreementForm.valid) {
            this.blockUIService.startBlockUILoader();

            const actionUrl = this.configService.agreementController;

            let agreementHeader: AgreementHeader = JSON.parse(JSON.stringify(this.currentAgreement));
            agreementHeader.agreementStatus = null;
            if (agreementHeader.agreementHeaderPricingDetails) {
                for (let priceDetail of agreementHeader.agreementHeaderPricingDetails) {
                    priceDetail.agreementPaymentMethod = null;
                    priceDetail.priceListHeader = null;
                    priceDetail.priceListPriceHeaderDetail = null;
                    priceDetail.priceListDetail = null;
                    priceDetail.id = 0;
                }
            }
            if (agreementHeader.agreementHeaderGeneralDetails) {
                for (let generalDetails of agreementHeader.agreementHeaderGeneralDetails) {
                    generalDetails.id = 0;
                }
            }
            agreementHeader.user = null;
            let formValues: AgreementHeader = this.manageAgreementForm.getRawValue();
            const dynamicFormData = this.formHandlerService.refineFormData(formValues);

            agreementHeader.formHeaderView = dynamicFormData;
            if (agreementHeader.formHeaderView)
                agreementHeader.formHeaderView.id = this.formHeaderAnswersId;
            agreementHeader.agreementLocationId = formValues.agreementLocationId;
            agreementHeader.statesId = formValues.statesId;
            agreementHeader.suburbId = formValues.suburbId;
            agreementHeader.clientTypeId = formValues.clientTypeId;
            agreementHeader.ndis = formValues.ndis;
            agreementHeader.startDate = adjustDateForTimeOffset(new Date(formValues.startDate));
            agreementHeader.endDate = adjustDateForTimeOffset(new Date(formValues.endDate));
            agreementHeader.isGeneralConscentRequired = this.isGeneralConsentRequired;
            agreementHeader.formHeaderAnswersId = this.formHeaderAnswersId === 0 ? null : this.formHeaderAnswersId;

            this._dataService.getAllByPost<any>(actionUrl, agreementHeader)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;
                    if (data != null) {
                        if (!data.isError) {
                            if (this.agreementId === undefined) {
                                this.agreementId = data.returnObject.id;
                                this.router.navigate(['./dashboard/agreement/manage', { id: this.agreementId, userId: this.userId }]);
                            }

                            if (this.currentAgreement.agreementStatusId === AgreementStatusType.AgreementComplete) {
                                window.location.reload();
                            }
                            this.agreementId = data.returnObject.id;
                            this.currentAgreement = data.returnObject;
                            this.formHeaderAnswersId = this.currentAgreement.formHeaderAnswersId === null ? 0 : this.currentAgreement.formHeaderAnswersId;
                            this.manageAgreementForm.patchValue(this.currentAgreement);
                            this.manageAgreementForm.get('agreementId').patchValue(this.currentAgreement.id);
                            this.manageAgreementForm.get('agreementStatus').patchValue(this.currentAgreement.agreementStatus.name);

                            this.manageAgreementForm.get('pricingGridModel').patchValue(this.currentAgreement.agreementHeaderPricingDetails);
                            this.manageAgreementForm.get('generalGridModel').patchValue(this.currentAgreement.agreementHeaderGeneralDetails);
                            this.manageAgreementForm.get('summaryTableGridModel').patchValue(this.currentAgreement.agreementHeaderSummaryTables);
                            this.pricingGridModel = this.currentAgreement.agreementHeaderPricingDetails;
                            this.generalGridModel = this.currentAgreement.agreementHeaderGeneralDetails;
                            this.summaryTableGridModel = this.currentAgreement.agreementHeaderSummaryTables;

                            this.getSupportCategories();
                            this.setEditMode(false);
                            this.getSummaryIndicator();
                            if (this.isNdis)
                                this.getGetFormHeader();

                            this.getSuburbsByStateId(this.currentAgreement.suburbId);

                            this.notificationService.sucess(null);
                        }
                        else {
                            this.notificationService.error(null);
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
        else {
            this.validateAllFormFields(this.manageAgreementForm);
        }

    }

    cancel() {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.agreementController + 'Cancel';
        const params = { agreementHeaderId: this.agreementId, formHeaderAnswerId: this.formHeaderAnswersId };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.notificationService.sucess(); }
                    else { this.notificationService.error(data.messages[0].description); }
                    setTimeout(function () { window.location.reload(); }, 2000);
                }
            }, error => () => { console.log('error'); this.notificationService.error(null); });
    }

    getSuburbsByStateId(suburbId = null) {
        const stateId = this.manageAgreementForm.get('statesId').value;
        this.manageAgreementForm.get('suburbId').reset();
        this.manageAgreementForm.get('suburbId').updateValueAndValidity();
        this.manageAgreementForm.get('suburbId').markAsUntouched();
        if (stateId > 0) {
            this.blockUIService.startBlockUILoader();
            const endpointUrl: string = this.configService.restServerURL + this.configService.referenceData;
            this._dataService.getAllByGetWithJson<any>(endpointUrl, [{ TypeId: ReferenceDataTypes.SUBURB, FilterId: stateId }])
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.allSuburbs = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.SUBURB }) as IReferenceData[], 'name');
                            this.suburbs = this.allSuburbs;
                            if (suburbId !== null) {
                                this.manageAgreementForm.get('suburbId').patchValue(suburbId.toString());
                            }
                        }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
    }

    handleFilterSuburb(value) {
        this.suburbs = this.allSuburbs.filter((s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1);
    }

    getSupportCategories() {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.registrationGroupController + this.configService.getSupportCategories;
        const params: any = {

        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.supportCategories = data.returnObject;

                        //Modify supportCategories list with aditional data
                        this.supportCategories.forEach(element => {
                            element.total = 0;
                            element.oneOffTotal = 0;
                            element.isSelected = false;
                            if (element.registrationGroups) {
                                element.registrationGroups.forEach(registrationGroup => {
                                    registrationGroup.total = 0;
                                    registrationGroup.oneOffTotal = 0;
                                    registrationGroup.ttpOption = 0;//Both
                                    registrationGroup.isSelected = false;
                                    registrationGroup.btnLabel = this.languageFileObject.default.App.Dashboard.AgreementList.SelectThis;

                                    if (!registrationGroup.agreementHeaderPricingDetails)
                                        registrationGroup.agreementHeaderPricingDetails = [];
                                })
                            }
                        });

                        //Update supportCategories value
                        this.manageAgreementForm.get('supportCategories').patchValue(this.supportCategories);

                        this.generatePriceListGridData();

                        this.generateOneOffPriceListGridData();

                        this.updateAgreementHeaderPricingDetails();

                        //Add Summary table entries if a new record
                        if (!this.summaryTableGridModel || this.summaryTableGridModel.length == 0) {

                            if (!this.summaryTableGridModel)
                                this.summaryTableGridModel = [];

                            this.supportCategories.forEach(category => {
                                let summaryRow: any = {};
                                summaryRow.id = 0;
                                summaryRow.goal = "";
                                summaryRow.total = 0;
                                summaryRow.agreementHeaderId = this.agreementId;
                                summaryRow.supportCategoryId = category.id;
                                summaryRow.supportCategory = category;
                                this.summaryTableGridModel.push(summaryRow);
                            });
                            this.manageAgreementForm.get('summaryTableGridModel').patchValue(this.summaryTableGridModel);

                        }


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

    generatePriceListGridData() {

        this.supportCategoryModel = _lodash.cloneDeep(this.supportCategories);

        // Add any exsisting agreementHeaderPricingDetails to registrationGroup, set selected items, calulate noOfDays
        this.supportCategoryModel.forEach(element => {
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {

                    let itemsForRegistrationGroup = this.pricingGridModel.filter(x => x.priceListHeader.registrationGroupId == registrationGroup.id && x.isOneOffPrice == false);

                    if (itemsForRegistrationGroup && itemsForRegistrationGroup.length > 0) {
                        itemsForRegistrationGroup.forEach(agHeaderPricingDetail => {
                            agHeaderPricingDetail.weekSummary = this.calendar.getDaysCountSummary(this.currentAgreement.startDate, this.currentAgreement.endDate, this.currentAgreement.statesId);

                            registrationGroup.ttpOption = agHeaderPricingDetail.ttpOption;

                            registrationGroup.agreementHeaderPricingDetails.push(agHeaderPricingDetail);

                        });
                        registrationGroup.agreementHeaderPricingDetails = _.sortBy(registrationGroup.agreementHeaderPricingDetails, (obj) => obj.priceListHeader.itemNumber);

                        element.isSelected = true;
                        registrationGroup.isSelected = true;
                        registrationGroup.btnLabel = this.languageFileObject.default.App.Dashboard.AgreementList.Selected;
                    }

                });
            }

        });

        //Set supportCategoryModel to update grid
        this.supportCategoryModel = this.supportCategoryModel ? this.supportCategoryModel.filter(x => x.isSelected == true) : [];

        //Update supportCategoryModel value
        this.manageAgreementForm.get('supportCategoryModel').patchValue(this.supportCategoryModel);

        this.calculatePriceTotals();

    }

    generateOneOffPriceListGridData() {

        this.supportCategoryOneOffModel = _lodash.cloneDeep(this.supportCategories);

        // Add any exsisting agreementHeaderPricingDetails to registrationGroup, set selected items, calulate noOfDays
        this.supportCategoryOneOffModel.forEach(element => {
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {

                    let itemsForRegistrationGroup = this.pricingGridModel.filter(x => x.priceListHeader.registrationGroupId == registrationGroup.id && x.isOneOffPrice == true);

                    if (itemsForRegistrationGroup && itemsForRegistrationGroup.length > 0) {
                        itemsForRegistrationGroup.forEach(agHeaderPricingDetail => {
                            agHeaderPricingDetail.weekSummary = this.calendar.getDaysCountSummary(this.currentAgreement.startDate, this.currentAgreement.endDate, this.currentAgreement.statesId);

                            registrationGroup.ttpOption = agHeaderPricingDetail.ttpOption;

                            registrationGroup.agreementHeaderPricingDetails.push(agHeaderPricingDetail);

                        });
                        registrationGroup.agreementHeaderPricingDetails = _.sortBy(registrationGroup.agreementHeaderPricingDetails, (obj) => obj.priceListHeader.itemNumber);

                        element.isSelected = true;
                        registrationGroup.isSelected = true;
                        registrationGroup.btnLabel = this.languageFileObject.default.App.Dashboard.AgreementList.Selected;
                    }

                });
            }

        });

        //Set supportCategoryOneOffModel to update grid
        this.supportCategoryOneOffModel = this.supportCategoryOneOffModel ? this.supportCategoryOneOffModel.filter(x => x.isSelected == true) : [];

        //Update supportCategoryOneOffModel value
        this.manageAgreementForm.get('supportCategoryOneOffModel').patchValue(this.supportCategoryOneOffModel);

        this.calculateOneOffPriceTotals();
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
                        }
                    });
                }
            });
        }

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

    navigateToPreviousStage() {

        if (!this.isEditView)
            this.router.navigate(['./dashboard/agreement', { id: this.userId }]);

        this.setEditMode(false);

        if (this.agreementId)
            this.getAgreement();
    }

    setEditMode(mode: boolean) {
        this.isEditView = mode;
        this.manageAgreementForm.get('isEditView').patchValue(mode);
        this.enableControlls(mode);
    }

    generalConcentToggle(event: MatCheckboxChange) {
        this.isGeneralConsentRequired = event.checked;
    }

    getAgreement() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + this.configService.getAgreement;
        const params = { 'id': this.agreementId };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.currentAgreement = data.returnObject;
                        this.manageAgreementForm.patchValue(this.currentAgreement);
                        this.manageAgreementForm.get('agreementStatus').patchValue(this.currentAgreement.agreementStatus.name);
                        this.isGeneralConsentRequired = this.currentAgreement.isGeneralConscentRequired;

                        const startDate: Date = this.manageAgreementForm.get('startDate').value;
                        this.minEndDate = new Date(startDate);
                        this.minEndDate.setDate(this.minEndDate.getDate() + 1);

                        this.manageAgreementForm.get('pricingGridModel').patchValue(this.currentAgreement.agreementHeaderPricingDetails);
                        this.manageAgreementForm.get('generalGridModel').patchValue(this.currentAgreement.agreementHeaderGeneralDetails);
                        this.manageAgreementForm.get('summaryTableGridModel').patchValue(this.currentAgreement.agreementHeaderSummaryTables);
                        this.pricingGridModel = this.currentAgreement.agreementHeaderPricingDetails;
                        this.generalGridModel = this.currentAgreement.agreementHeaderGeneralDetails;
                        this.summaryTableGridModel = this.currentAgreement.agreementHeaderSummaryTables;

                        this.formHeaderAnswersId = this.currentAgreement.formHeaderAnswersId ? this.currentAgreement.formHeaderAnswersId : 0;
                        this.getSupportCategories();
                        this.enableControlls(false);
                        if (this.isNdis)
                            this.getGetFormHeader();
                        this.getSuburbsByStateId(this.currentAgreement.suburbId);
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

    editView() {
        this.setEditMode(true);
    }

    enableControlls(isEnable: boolean) {
        isEnable ? this.manageAgreementForm.enable() : this.manageAgreementForm.disable();

        this.manageAgreementForm.get('agreementStatus').disable();

        if (this.agreementId)
            this.manageAgreementForm.get('clientTypeId').disable();

        if (isEnable) {
            this.generalConsentRequiredDisabled = false;
            this.isNdis = false;
            this.isCdc = false;
            if (this.currentAgreement.clientTypeId == ClientTypes.ndis) {
                this.isNdis = true;
                this.manageAgreementForm.get('ndis').enable();
            }
            else if (this.currentAgreement.clientTypeId == ClientTypes.cdc) {
                this.isCdc = true;
                this.manageAgreementForm.get('ndis').disable();
            }
            else {
                this.isNdis = false;
                this.manageAgreementForm.get('ndis').disable();
            }
        }
        else {
            this.manageAgreementForm.get('ndis').disable();
            this.generalConsentRequiredDisabled = true;
            this.isNdis = false;
            this.isCdc = false;
            if (this.currentAgreement.clientTypeId == ClientTypes.ndis) {
                this.isNdis = true;
            }
            else if (this.currentAgreement.clientTypeId == ClientTypes.cdc) {
                this.isCdc = true;
            }
            else {
                this.isNdis = false;
            }
        }
    }

    clientTypeChange(event: MatSelectChange) {
        if (event.value == ClientTypes.ndis) {
            this.isNdis = true;
            this.isCdc = false;
            this.manageAgreementForm.get('ndis').enable();
            this.getNdisNumnber(this.userId);
        }
        else if (event.value == ClientTypes.cdc) {
            this.isCdc = true;
            this.isNdis = false;
            this.manageAgreementForm.get('ndis').disable();
            this.manageAgreementForm.get('ndis').setValue('');
        }
        else {
            this.isNdis = false;
            this.isCdc = false;
            this.manageAgreementForm.get('ndis').disable();
            this.manageAgreementForm.get('ndis').setValue('');
        }


    }

    getNdisNumnber(clientId: any) {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementController + 'GetClientNdisNumber';
        const params: any = {
            id: Number(clientId)
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.currentClientName = data.returnObject.fullName;
                        this.ndisNumber = data.returnObject.referenceNo;
                        this.manageAgreementForm.get('ndis').patchValue(this.ndisNumber);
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

    viewForms() {
        this.router.navigate(['./dashboard/agreement/agreement-forms-register', { agreementId: this.agreementId, userId: this.userId, agHeaderUniqueId: this.currentAgreement.uniqueId }]);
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

    getPriceListHeaders() {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.agreementPricingDetailsController + this.configService.getPriceListHeaders;
        const params: any = {

        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.priceListHeaders = data.returnObject;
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

    updatePriceValues(event: MatSelectChange) {

        if (!event.value)
            return;

        if (event.source.id === 'statesId') { this.getSuburbsByStateId(); }

        let formValues: AgreementHeader = this.manageAgreementForm.getRawValue();
        let currentStateId = formValues.statesId;
        let currentAgreementLocationId = formValues.agreementLocationId;

        this.pricingGridModel = this.manageAgreementForm.get('pricingGridModel').value;

        if (this.pricingGridModel) {
            for (let priceDetail of this.pricingGridModel) {

                let priceListPriceHeaders = this.priceListHeaders.find(x => x.id == priceDetail.priceListHeader.id).priceListPriceHeaders;

                const now = new Date();
                let closest = null;
                let effectivePriceListPriceHeader: any = {};

                priceListPriceHeaders.forEach(function (d) {
                    const date = new Date(d.fromDay);

                    if (!closest || (date <= now && (date > new Date(closest) || date > closest))) {
                        closest = d.fromDay;
                        effectivePriceListPriceHeader = d;
                    }
                });

                if (priceDetail.priceListHeader.priceListTypeId == PriceListType.na) {
                    priceDetail.priceListPriceHeaderDetailId = null;
                    priceDetail.baseRate = 0;
                }
                else if (priceDetail.priceListHeader.priceListTypeId == PriceListType.stateBased) {

                    if (currentAgreementLocationId == PriceListTypeDetail.remote) {
                        priceDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateRemote).id : null;
                        priceDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateRemote).unitPrice : 0;
                    }
                    else if (currentAgreementLocationId == PriceListTypeDetail.veryRemote) {
                        priceDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateVeryRemote).id : null;
                        priceDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.id == PriceListTypeDetail.stateVeryRemote).unitPrice : 0;
                    }
                    else {
                        priceDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.stateId == currentStateId).id : null;
                        priceDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.stateId == currentStateId).unitPrice : 0;
                    }
                }
                else if (priceDetail.priceListHeader.priceListTypeId == PriceListType.locationBased) {
                    priceDetail.priceListPriceHeaderDetailId = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.agreementLocationId == currentAgreementLocationId).id : null;
                    priceDetail.baseRate = effectivePriceListPriceHeader.priceListPriceHeaderDetails ? effectivePriceListPriceHeader.priceListPriceHeaderDetails.find(x => x.priceListTypeDetail.agreementLocationId == currentAgreementLocationId).unitPrice : 0;
                }

                let unitAmount: number = priceDetail.unitAmount;
                let baseRate: number = priceDetail.baseRate;
                let noOfStaff: number = priceDetail.noOfStaff;
                let duration: number = priceDetail.duration;
                let weeklyCost: number = 0.00;
                let annualCost: number = 0.00;

                if (priceDetail.priceListHeader.unitId == Unit.week || priceDetail.priceListHeader.unitId == Unit.month || priceDetail.priceListHeader.unitId == Unit.year) {
                    weeklyCost = 0.00;
                    annualCost = unitAmount * baseRate * noOfStaff;
                }
                else if (priceDetail.priceListHeader.unitId == Unit.each || priceDetail.priceListHeader.unitId == Unit.hour || priceDetail.priceListHeader.unitId == Unit.day) {
                    weeklyCost = unitAmount * baseRate * noOfStaff;
                    annualCost = weeklyCost * duration;
                }
                priceDetail.weeklyCost = weeklyCost;
                priceDetail.annualCost = annualCost;
            }
        }
        this.manageAgreementForm.get('pricingGridModel').patchValue(this.pricingGridModel);
        this.calculatePriceTotals();
        this.calculateOneOffPriceTotals();



    }

    calculateWeekSummary(event: MatDatepickerInputEvent<Date>) {

        let startDate: Date = this.manageAgreementForm.get('startDate').value;
        let endDate = this.manageAgreementForm.get('endDate').value;
        let stateId = this.manageAgreementForm.get('statesId').value;

        this.minEndDate = new Date(startDate);
        this.minEndDate.setDate(this.minEndDate.getDate() + 1);
        this.manageAgreementForm.get('endDate').markAsTouched();

        this.supportCategoryModel.forEach(element => {
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {

                    if (registrationGroup.agreementHeaderPricingDetails && registrationGroup.agreementHeaderPricingDetails.length > 0) {
                        registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {
                            agHeaderPricingDetail.weekSummary = this.calendar.getDaysCountSummary(startDate, endDate, stateId);

                        });
                    }
                });
            }
        });

        this.supportCategoryOneOffModel.forEach(element => {
            if (element.registrationGroups) {
                element.registrationGroups.forEach(registrationGroup => {

                    if (registrationGroup.agreementHeaderPricingDetails && registrationGroup.agreementHeaderPricingDetails.length > 0) {
                        registrationGroup.agreementHeaderPricingDetails.forEach(agHeaderPricingDetail => {
                            agHeaderPricingDetail.weekSummary = this.calendar.getDaysCountSummary(startDate, endDate, stateId);

                        });
                    }
                });
            }
        });
    }

    // #region agreement complete

    agreementComplete() {
        if (this.manageAgreementForm.valid) {
            this.currentAgreement.agreementStatusId = AgreementStatusType.AgreementComplete;
            this.saveAgreement();
        }
        else {
            this.validateAllFormFields(this.manageAgreementForm);
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllRequiredField, title: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllHeader });
        }
    }

    validateLineItems() {
        const value = this.manageAgreementForm.getRawValue();
        let isValid = true;
        if (value.supportCategoryModel !== undefined && value.supportCategoryModel !== null && value.supportCategoryModel.length > 0) {
            value.supportCategoryModel.forEach(spm => {
                spm.isInvalid = false;
                spm.registrationGroups.forEach(rgp => {
                    rgp.isInvalid = false;
                    rgp.agreementHeaderPricingDetails.forEach(element => {
                        element.isInvalid = false;
                        if (element.debtorId === undefined || element.debtorId === null) {
                            element.isInvalid = true;
                            isValid = false;
                            if (!rgp.isInvalid) rgp.isInvalid = true;
                        }
                    });
                    if (rgp.isInvalid && !spm.isInvalid) {
                        spm.isInvalid = true;
                    }
                });
            });

        }



        return isValid;
        //pricingGridModel // debtorId
        //formHeaderSection//formHeaderViewSectionComponent//formComponentId == 7

    }

    getStatusUpdateConfirmation() {
        let modelObject = {
            message: this.languageFileObject.default.App.Dashboard.AgreementList.ArchivedMsg,
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.agreementComplete();
            }
        });
    }
}