import { BaseModel } from 'src/shared/models/base-model';
import { EmployeeItemComplianceAnswer } from './employee-item-compliance-answer';
import { EmployeeItemCustomFieldAnswer } from './employee-item-custom-field-answer';
import { EmployeeItemDocumentDetail } from './employee-item-document-detail';

export class EmployeeItem extends BaseModel {
    employeeId: number;
    itemId: number;
    issuedDate: Date;
    expirationDate: Date;
    item: any;
    employeeItemStatusId: number;
    employeeItemStatus: any;
    employeeItemDocumentDetails: EmployeeItemDocumentDetail[];
    employeeItemComplianceAnswers: EmployeeItemComplianceAnswer[];
    employeeItemCustomFieldAnswers: EmployeeItemCustomFieldAnswer[];
    employeeItemHrFormHeaders: any[];

    isApproved?: boolean;
    comment: string;
    isEvidenceNotRequired: boolean;
}