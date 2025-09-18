import { Component, EventEmitter, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { FileRestrictions, RemoveEvent, UploadEvent } from '@progress/kendo-angular-upload';
import { UploadFileRestrictions } from '../../../../../shared/models/general-constants';

import * as _ from 'underscore';

@Component({
    selector: 'app-resource-amendment-request-attachement-dialog.component',
    templateUrl: './resource-amendment-request-attachement-dialog.component.html'
})

export class ResourceExpenseAttachmentAddDialogComponent extends FormHandlerService {

    public attachment: any;

    public isValid = true;

    onAdd = new EventEmitter();
    private languageFileObject: any;

    public formGroup: UntypedFormGroup;

    public isAdd = true;

    constructor(public dialog: MatDialogRef<ResourceExpenseAttachmentAddDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , public fb: UntypedFormBuilder) {
        super();
        this.languageFileObject = this.configService.languageFileObject;
        this.isAdd = data.isAdd;
        if (this.isAdd) this.createForm();
        else { this.attachment = data.formGroup.get('expenseAttachments').value;  }
    }

    public createForm() {
        this.formGroup = this.fb.group({ fileAttachment: new UntypedFormControl('', Validators.required) });
    }

    public uploadRestrictions: FileRestrictions = { allowedExtensions: UploadFileRestrictions.fileType };

    valueChange(event: UploadEvent) {
        const self = this;
        for (let i = 0; i < event.files.length; i++) {
            const file = event.files[i];
            if (!file.validationErrors) {
                const reader = new FileReader();
                reader.readAsArrayBuffer(file.rawFile);
                reader.onload = function (e) {
                    const attachments = self.formGroup.get('fileAttachment').value;
                    const newAttachment: any = {};
                    // get file content  
                    let binary = '';
                    const bytes = new Uint8Array(<ArrayBuffer>reader.result);
                    const length = bytes.byteLength;
                    for (let i = 0; i < length; i++) { binary += String.fromCharCode(bytes[i]); }
                    const splitFileName = file.name.split(file.extension, 1);
                    const derivedFileName = !_.isNull(splitFileName) ? splitFileName[0] : file.name;
                    newAttachment.originalFileName = file.name;
                    newAttachment.name = file.name;
                    newAttachment.file = btoa(binary);
                    newAttachment.fileName = derivedFileName + '_' + file.uid + file.extension;
                    newAttachment.FileExtension = file.extension;
                    newAttachment.fileType = file.rawFile.type;
                    newAttachment.FileLength = file.size;
                    newAttachment.isActive = true;
                    self.attachment = newAttachment;
                    self.isValid = true;
                    self.formGroup.get('fileAttachment').patchValue(newAttachment);
                    if (attachments !== undefined && attachments !== null && attachments.length > 0) {
                        attachments.push(newAttachment);
                        self.formGroup.get('fileAttachment').patchValue(newAttachment);
                    } else {
                        const attachmentDetails = [];
                        attachmentDetails.push(newAttachment);
                        self.formGroup.get('fileAttachment').patchValue(attachmentDetails);
                    }
                }
            }
            else {
                if (file.validationErrors && file.validationErrors.length > 0) {
                    if (file.validationErrors[0] === 'invalidFileExtension') {
                        this.notificationService.error(this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Components.Attachments.FileTypeRestrictionMsg);
                    }
                }
            }
        }
    }

    removeEventHandler(files: RemoveEvent): void {
        if (!_.isNull(files)) {
            const attachments = this.formGroup.get('fileAttachment').value;
            const refinedFileList = _.reject(attachments, function (d) {
                if (!_.isEmpty(files[0]['fileName'])) {
                    return d.fileName === files[0]['fileName'];
                }
                else {
                    return d.originalFileName === files[0]['name'];
                }
            });
            this.attachment = {};
            this.formGroup.get('fileAttachment').patchValue(refinedFileList);
            this.formGroup.updateValueAndValidity();
        }
    }

    add() {
        if (this.formGroup.valid) {
            this.onAdd.emit(this.attachment);
            this.dialog.close({ event: 'Cancel' });
        }
        else { this.isValid = false; }
    }

    removeAttachment(index: number) {
        this.attachment.splice(index, 1);
        this.data.formGroup.get('expenseAttachments').patchValue(this.attachment);
    }

    apply() {
        this.onAdd.emit(this.attachment);
        this.dialog.close({ event: 'Cancel' });
    }

    viewItem(item) {
        let imageUrl = `data:${item.fileType}/${item.fileType.replace('.', '')};base64,${item.file}`;
        const byteCharacters = atob(imageUrl.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: item.fileType });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    }
}