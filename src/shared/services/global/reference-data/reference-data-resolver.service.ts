import { Injectable } from '@angular/core'

import { DataService } from '../data.service'
import { ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { Configuration } from '../../../utilities/configuration';

@Injectable()
export class AccountInformationResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.GENDER }, { TypeId: ReferenceDataTypes.CARE_TYPE }, { TypeId: ReferenceDataTypes.RELATIONSHIPS }, { TypeId: ReferenceDataTypes.STATES }, { TypeId: ReferenceDataTypes.SOURCE }, { TypeId: ReferenceDataTypes.CARE_TYPE }, { TypeId: ReferenceDataTypes.PETS }, { TypeId: ReferenceDataTypes.HOBBIES }, { TypeId: ReferenceDataTypes.LANGUAGES }, { TypeId: ReferenceDataTypes.CULTURAL_BACKGROUND }, { TypeId: ReferenceDataTypes.RELIGION }, { TypeId: ReferenceDataTypes.MEDICAL_NEEDS }, { TypeId: ReferenceDataTypes.CLIENT_TYPES }, { TypeId: ReferenceDataTypes.AGREEMENT_LOCATIONS }]);
    }
}

@Injectable()
export class AgreementInformationResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.STATES }, { TypeId: ReferenceDataTypes.AGREEMENT_LOCATIONS }, { TypeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS },{ TypeId: ReferenceDataTypes.CUSTOM_FLAGS },{ TypeId: ReferenceDataTypes.SUPPLIERS }]);
    }
}


@Injectable()
export class AgreementFormsRegisterDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.AGREEMENT_FORM_TYPES }]);
    }
}


@Injectable()
export class AgreementPricingListDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.PRICE_LIST_TYPES }, { TypeId: ReferenceDataTypes.UNITS }, { TypeId: ReferenceDataTypes.SUPPORT_CATEGORY }, { TypeId: ReferenceDataTypes.RATIOS }]);
    }
}

@Injectable()
export class AgreementManageDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_TYPES }, { TypeId: ReferenceDataTypes.STATES }, { TypeId: ReferenceDataTypes.AGREEMENT_LOCATIONS }, { TypeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS }, { TypeId: ReferenceDataTypes.SUPPLIER_SERVICE_CATEGORY }, { TypeId: ReferenceDataTypes.SUPPLIER_SERVICE_SCHEDULE }]);
    }
}

@Injectable()
export class CompanyConfigurationDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_TYPES },{ TypeId: ReferenceDataTypes.USRSUBSIDIARIES },{ TypeId: ReferenceDataTypes.CLIENT_TYPES }]);
    }
}


@Injectable()
export class EmployeeDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.ITEM_TYPES }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }, { TypeId: ReferenceDataTypes.GENDER }, { TypeId: ReferenceDataTypes.SUBSIDIARIES }, { TypeId: ReferenceDataTypes.COUNTRIES_DATA }, { TypeId: ReferenceDataTypes.EMPLOYEE_LEAVE_TYPES }, { TypeId: ReferenceDataTypes.TEAM_MEMEBER_TYPES }, { TypeId: ReferenceDataTypes.EMPLOYEMENT_TYPES }]);
    }
}

@Injectable()
export class LocalUserDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.ROLES }, { TypeId: ReferenceDataTypes.SUBSIDIARIES }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }, { TypeId: ReferenceDataTypes.USER_TYPES }]);
    }
}

@Injectable()
export class ClientDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.USRSUBSIDIARIES }, 
            { TypeId: ReferenceDataTypes.MARITAL_STATUS }, { TypeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS }, 
            { TypeId: ReferenceDataTypes.CLIENT_EXPENSE_TYPES }, { TypeId: ReferenceDataTypes.BILL_PAYMENT_TYPES }, 
            { TypeId: ReferenceDataTypes.CUSTOM_FLAGS }, { TypeId: ReferenceDataTypes.SUPPLIERS }, { TypeId: ReferenceDataTypes.GENDER }, 
            { TypeId: ReferenceDataTypes.USER_SUBSIDIARIES_WITHCHILDS }, { TypeId: ReferenceDataTypes.CLIENT_TYPES }, 
            { TypeId: ReferenceDataTypes.SUPPLEMENT_DETAILS }, { TypeId: ReferenceDataTypes.CLIENT_CATEGORY }, { TypeId: ReferenceDataTypes.EVENTSCHEDULE_CLIENT_BILLING_TEMPLATES },
            { TypeId: ReferenceDataTypes.SUBSIDIARIES }, { TypeId: ReferenceDataTypes.STATES }, { TypeId: ReferenceDataTypes.AGREEMENT_LOCATIONS }, { TypeId: ReferenceDataTypes.DOCUMENT_HEADER_STATUS }, { TypeId: ReferenceDataTypes.SHIFT_STATUS }, { TypeId: ReferenceDataTypes.CLIENT_CONTRIBUTION_CATEGORY }]);
    }
}

@Injectable()
export class FormBuilderLandingDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.FORMCATEGORY }]);
    }
}

@Injectable()
export class FormBuilderSignatureLandingDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.FORMCATEGORY }]);
    }
}


@Injectable()
export class IncidentDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.INCIDENT_HEADER_STATUS }]);
    }
}

@Injectable()
export class BusinessPartnerDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.USRSUBSIDIARIES }]);
    }
}

@Injectable()
export class PlacementDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.ITEM_TYPES }, { TypeId: ReferenceDataTypes.PLACEMENT_STATUS }]);
    }
}

@Injectable()
export class CdcDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.SUPPLIER_SERVICE_CATEGORY }, { TypeId: ReferenceDataTypes.SUPPLIER_SERVICE_SCHEDULE }, { TypeId: ReferenceDataTypes.FREQUENCY }, { TypeId: ReferenceDataTypes.HCP_FEE_TYPES }]);
    }
}

@Injectable()
export class FormTemplateDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.ROLES }]);
    }
}

@Injectable()
export class RegistrationGroupDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.SUPPORT_CATEGORY }]);
    }
}

@Injectable()
export class SubsidiaryTimeZoneDataResolver {
    constructor(private dataService: DataService, public _configuration: Configuration) {
    }
    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.TIME_ZONE }]);
    }
}

@Injectable()
export class CalendarDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CALENDER_EVENT_TYPES }, { TypeId: ReferenceDataTypes.STATES }]);
    }
}

@Injectable()
export class CalendarLandingDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CALENDER_EVENT_TYPES }, { TypeId: ReferenceDataTypes.STATES }]);
    }
}

@Injectable()
export class DynamicStatusCreateDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.ITEM_TYPES }]);
    }
}

@Injectable()
export class LineItemCreateDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.PRICE_LIST_TYPES }, 
            { TypeId: ReferenceDataTypes.UNITS }, { TypeId: ReferenceDataTypes.SUPPORT_CATEGORY }, { TypeId: ReferenceDataTypes.RATIOS }, 
            { TypeId: ReferenceDataTypes.WEEK_TYPE, FilterId: 1 }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }]);
    }
}

@Injectable()
export class AgedCareCreateDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.UNITS }, { TypeId: ReferenceDataTypes.WEEK_TYPE, FilterId:4},
        { TypeId: ReferenceDataTypes.USRSUBSIDIARIES },{ TypeId: ReferenceDataTypes.SERVICE_TYPE },{ TypeId: ReferenceDataTypes.CATEGORY_TYPE }]);
    }
}

@Injectable()
export class IcareCreateDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.UNITS }, { TypeId: ReferenceDataTypes.WEEK_TYPE, FilterId:5}, { TypeId: ReferenceDataTypes.CODE}]);
    }
}

@Injectable()
export class DebtorDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS },{ TypeId: ReferenceDataTypes.CUSTOM_FLAGS }]);
    }
}

@Injectable()
export class ShiftScheduledResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_TYPES }]);
    }
}

@Injectable()
export class PayrollDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.USRSUBSIDIARIES } ,{ TypeId: ReferenceDataTypes.TIME_ZONE }, { TypeId: ReferenceDataTypes.CLIENT_TYPES },{ TypeId: ReferenceDataTypes.CLIENT_CATEGORY },{ TypeId: ReferenceDataTypes.TEAMMEMBER_DYNAMICFORM_CONTROLNAME },{ TypeId: ReferenceDataTypes.SHIFT_PERIOD }]);
    }
}

@Injectable()
export class BillingDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_TYPES }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }, { TypeId: ReferenceDataTypes.CUSTOM_FLAGS }, { TypeId: ReferenceDataTypes.CLIENT_CATEGORY }]);
    }
}

@Injectable()
export class BillingTotalHoursDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_TYPES }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }]);
    }
}

@Injectable()
export class RosterViewDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.ERROR_EVENTS }, { TypeId: ReferenceDataTypes.CANCELLATION_REASON }]);
    }
}

@Injectable()
export class DashboardDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_TYPES }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }, { TypeId: ReferenceDataTypes.CLIENT_NOTE_CATEGORIES }]);
    }
}

@Injectable()
export class ExpenseApprovalDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.USRSUBSIDIARIES }]);
    }
}

@Injectable()
export class SupplierDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.STATES }, { TypeId: ReferenceDataTypes.USRSUBSIDIARIES }]);
    }
}

@Injectable()
export class ReportDataResolver {

    constructor(private dataService: DataService, public _configuration: Configuration) {
    }

    resolve() {
        const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.dataService.getAllByGetWithJson(endpointUrl, [{ TypeId: ReferenceDataTypes.CLIENT_NOTE_CATEGORIES },{ TypeId: ReferenceDataTypes.USRSUBSIDIARIES }]);
    }
}