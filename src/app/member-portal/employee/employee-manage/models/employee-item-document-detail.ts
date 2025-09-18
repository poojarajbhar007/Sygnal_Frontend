import { BaseModel } from 'src/shared/models/base-model';

export class EmployeeItemDocumentDetail extends BaseModel {
    employeeItemId: number;
    name: string;
    fileName: string;
    fileType: string;
    fileExtension: string;
    size: number;
    fileUrl: string;
    file: string;
    isApproved?: boolean;
    isApprovedText: string;
    comment: string;
}