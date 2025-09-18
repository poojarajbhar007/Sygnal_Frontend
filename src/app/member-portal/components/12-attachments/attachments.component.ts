import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { UploadEvent, RemoveEvent, FileRestrictions } from '@progress/kendo-angular-upload';
import { ComponentBase } from '../common/component-base.component';
import * as _ from 'underscore';
import { UploadFileRestrictions } from '../../../../shared/models/general-constants';
import { FormHeaderViewAnswerAttachmentDetails } from '../models/form-header-view-answer-attachment-details';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { Configuration } from '../../../../shared/utilities/configuration';

@Component({
    selector: 'attachments-directive',
    templateUrl: './attachments.component.html'
})

export class FormBuilderAttachmentsComponent extends ComponentBase implements OnInit {

    @Input() component: UntypedFormGroup;
    @Input() isComponentTitleVisible: boolean = true;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;
    private languageFileObject: any;

    constructor(public fb: UntypedFormBuilder, private notificationService: NotificationHandlerService, private configService: Configuration) {
        super(fb)
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        this.bindModel();
        this.addBranchingControllers(this.component);
    }

    bindModel() {
        const attachments = this.component.get('formHeaderViewAnswerAttachmentDetails').value;
        if (attachments !== undefined && attachments !== null && attachments.length > 0) {
            this.component.get([this.controllerName]).patchValue(attachments);
        }
    }

    public uploadRestrictions: FileRestrictions = {
        allowedExtensions: UploadFileRestrictions.fileType
    };

    valueChange(event: UploadEvent) {

        var self = this;
        for (let i = 0; i < event.files.length; i++) {
            let file = event.files[i];
            if (!file.validationErrors) {
                let reader = new FileReader();
                reader.readAsArrayBuffer(file.rawFile);
                reader.onload = function (e) {
                    // get file content  
                    var binary = "";
                    var bytes = new Uint8Array(<ArrayBuffer>reader.result);
                    var length = bytes.byteLength;
                    for (var i = 0; i < length; i++) {
                        binary += String.fromCharCode(bytes[i]);
                    }
                    const attachments = self.component.get('formHeaderViewAnswerAttachmentDetails').value;

                    const newAttachment = new FormHeaderViewAnswerAttachmentDetails();
                    var splitFileName = file.name.split(file.extension, 1);
                    var derivedFileName = !_.isNull(splitFileName) ? splitFileName[0] : file.name;
                    newAttachment.originalFileName = file.name;
                    newAttachment.name = file.name;
                    newAttachment.file = btoa(binary);
                    newAttachment.fileName = derivedFileName + '_' + file.uid + file.extension;
                    newAttachment.FileExtension = file.extension;
                    newAttachment.fileType = file.extension;
                    newAttachment.FileLength = file.size;
                    newAttachment.formHeaderSectionComponentId = parseInt(self.controllerName);
                    newAttachment.isActive = true;

                    if (attachments !== undefined && attachments !== null && attachments.length > 0) {
                        attachments.push(newAttachment);
                        self.component.get([self.controllerName]).patchValue(newAttachment);
                    } else {
                        const attachmentDetails = new Array<FormHeaderViewAnswerAttachmentDetails>();
                        attachmentDetails.push(newAttachment);
                        self.component.get('formHeaderViewAnswerAttachmentDetails').patchValue(attachmentDetails);
                        self.component.get([self.controllerName]).patchValue(newAttachment);
                    }

                }
            }
            else {
                if (file.validationErrors && file.validationErrors.length > 0) {
                    if (file.validationErrors[0] == "invalidFileExtension") {
                        this.notificationService.error(this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Components.Attachments.FileTypeRestrictionMsg);
                    }
                }                   
            }
        }       
    }

    removeEventHandler(files: RemoveEvent): void {
        if (!_.isNull(files)) {
            const attachments = this.component.get('formHeaderViewAnswerAttachmentDetails').value;
            var refinedFileList = _.reject(attachments, function (d) {
                if (!_.isEmpty(files[0]['fileName'])) {
                    return d.fileName === files[0]['fileName'];
                }
                else {
                    return d.originalFileName === files[0]['name'];
                }
            });
            this.component.get([this.controllerName]).patchValue(refinedFileList);
            this.component.get('formHeaderViewAnswerAttachmentDetails').patchValue(refinedFileList);
        }
    }

    viewEventHandler(files: any) {

        if (!_.isNull(files)) {

            if (!_.isEmpty(files[0].blobURL)) {
                window.open(files[0].blobURL, '_blank');
            }
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
}