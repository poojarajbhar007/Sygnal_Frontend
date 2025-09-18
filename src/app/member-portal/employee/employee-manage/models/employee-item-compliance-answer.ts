import { BaseModel } from 'src/shared/models/base-model';

export class EmployeeItemComplianceAnswer extends BaseModel {
    employeeItemId: number;
    itemSecondaryFieldsId: number;
    itemSecondaryFieldTeritoraryId: number;
    parentId: number;
}