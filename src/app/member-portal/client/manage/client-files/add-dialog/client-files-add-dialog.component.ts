import { Component, EventEmitter, Inject, OnInit, Output, ViewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AddressDetails } from '../../../../components/11-address/address-details';
import * as _ from 'underscore';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { finalize } from 'rxjs/operators';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';



@Component({
    selector: 'client-files-add-dialog-component',
    templateUrl: './client-files-add-dialog.component.html'
})

export class ClientFilesAddDialogComponent {

    public get data(): any { return this._data; }
    public set data(value: any) { this._data = value; }
    onAdd = new EventEmitter();
    public imageUrl: string = "./../../../../assets/images/file.svg";
    private languageFile: any;
    public clientFileForm: UntypedFormGroup;
    public fileName: any;
    clientObjId: number = 0;
    
    constructor(public dialogRef: MatDialogRef<ClientFilesAddDialogComponent>
        , @Inject(MAT_DIALOG_DATA) private _data: any
        , public fb: UntypedFormBuilder
        , private blockUIService: UILoaderService
        , private _dataService: DataService
        , private configs: Configuration
        , private notificationService: NotificationHandlerService) {
        this.languageFile = configs.languageFileObject;
        this.clientObjId = this.data.clientId;
        this.createForm();
    }

    createForm() {
        this.clientFileForm = this.fb.group({
            id: 0,
            fileName: ['', Validators.required],
            clientId: ['', Validators.required],
            isViewable: false,
            fileDetail: ['', Validators.required]
        });

        this.bindData();
    }

    bindData() {
        if (this.data.dataItem !== undefined && this.data.dataItem !== null) {
            this.clientFileForm.patchValue(this.data.dataItem);
           
        }
    }
 

    invokeEvent() {
        if (this.clientFileForm.get('fileName').valid) {
        const obj = this.clientFileForm.getRawValue();
        const dynamicFormData = obj;
        var saveDataObj = {};
        saveDataObj = dynamicFormData;

        saveDataObj['fileName'] = this.clientFileForm.get('fileName').value;
        saveDataObj['fileDetail'] = this.clientFileForm.get('fileDetail').value;
        saveDataObj['isViewable'] = this.clientFileForm.get('isViewable').value;
        saveDataObj['clientId'] = this.clientObjId;
        if(saveDataObj['fileDetail'] == "")
                        {
                        const fileDetail: any = {
                            file: "",
                            originalFileName: "",
                            fileExtension: "",
                            fileSize: 0,
                            fileName: "",
                            fileType: ""
                        };
                        saveDataObj['fileDetail'] = fileDetail;
                    }
                   var extention = saveDataObj['fileDetail'].fileExtension;
                   if((saveDataObj['id'] == 0 || extention.toLowerCase() == 'pdf' || extention.toLowerCase() == 'jpg' || extention.toLowerCase() == 'png' || extention.toLowerCase() == 'jpeg') &&  extention != "")
                    {
                        this.save(saveDataObj);
                    }
                    else if(saveDataObj['id'] > 0 && ( extention.toLowerCase() == 'pdf' || extention.toLowerCase() == 'jpg' || extention.toLowerCase() == 'png' || extention.toLowerCase() == 'jpeg' || extention == ""))
                    {
                        this.save(saveDataObj);
                    }
                    else
                    {
                        this.notificationService.error(this.languageFile.default.App.Dashboard.ClientManage.ClientFileUpload.Dialog.FileTypeNotAllowedMsg);
                    }
                }
                else
                {
                    this.clientFileForm.markAllAsTouched();
                }
       
    }

   
    public save(saveDataObj:any) {
       
            this.blockUIService.startBlockUILoader();
            const url = this.configs.clientFileController;
            
            this._dataService.add<any>(url, saveDataObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            if (response) {
                                if(saveDataObj.id == 0){
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.SuccessMessage, title: "" });
                                }else{
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
                                }
                                this.onAdd.emit();
                            }
                        }
                        else { this.notificationService.error(data.messages[0].description); }
                    }
                },
                    error => () => { console.log('error'); this.notificationService.error(null); });
      
    }

    readFile(file) {

        var readerUrl = new FileReader();

        readerUrl.onload = function (e) {
            this.imageUrl = e.target.result;
        }.bind(this);

        readerUrl.readAsDataURL(file);

        var fileData = new Blob([file]);

        var reader = new FileReader();

        reader.readAsArrayBuffer(fileData);
        reader.onload = function (e) {
            var binary = "";
            var bytes = new Uint8Array(<ArrayBuffer>reader.result);
            var length = bytes.byteLength;
            for (var i = 0; i < length; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            const fileDetail: any = {
                file: btoa(binary),
                originalFileName: file.name,
                fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                fileSize: file.size,
                fileName: file.name,
                fileType: file.type
            };
            if(fileDetail.fileExtension.toLowerCase() == 'pdf' || fileDetail.fileExtension.toLowerCase() == 'jpg' || fileDetail.fileExtension.toLowerCase() == 'png' || fileDetail.fileExtension == 'jpeg')
            {
                if(fileDetail.fileExtension.toLowerCase() == 'pdf')
                {
                    this.imageUrl = "./../../../../assets/images/pdf-icon.png";
                }
                
                if(fileDetail.fileSize <= 20000000)
                {
                    this.clientFileForm.get('fileDetail').patchValue(fileDetail);
                }
                else{
                    this.imageUrl = './../../../../assets/images/file.svg';
                    this.notificationService.error(this.languageFile.default.App.Dashboard.ClientManage.ClientFileUpload.Dialog.FileMaxSizeincreasedMsg);
                }
            
            }
            else
            {
                this.imageUrl = './../../../../assets/images/file.svg';
                this.notificationService.error(this.languageFile.default.App.Dashboard.ClientManage.ClientFileUpload.Dialog.FileTypeNotAllowedMsg);
            }
            
        }.bind(this);

        
    }

    uploadFile(event) {

        const files: FileList = event.target.files;

        if (files.length > 0)
            this.readFile(files[0]);

        // Clear the input
        event.target.value = null;

    }

    closeDialog() { this.dialogRef.close({ event: 'Cancel' }); }
    
}