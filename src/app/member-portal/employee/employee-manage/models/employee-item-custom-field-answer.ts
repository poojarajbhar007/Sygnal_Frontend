import { BaseModel } from 'src/shared/models/base-model';

export class EmployeeItemCustomFieldAnswer extends BaseModel {
    employeeItemId: number;
    itemCustomFieldsId: number;
    itemCustomFieldOptionId: number;
    fieldValue: string;
}