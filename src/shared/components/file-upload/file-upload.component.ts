import * as _ from 'underscore';
import { UntypedFormControl } from '@angular/forms';
import { RemoveEvent, UploadEvent } from '@progress/kendo-angular-upload';
import { Component, OnInit, Input } from '@angular/core';
import { DocumentTypes } from '../../models/general-constants';

@Component({
    selector: 'file-upload',
    templateUrl: './file-upload.component.html'
})

export class FileUploadComponent implements OnInit {

    @Input('formGroup') formGroup: any;
    @Input('documentType') documentType: any;
    @Input('carePlanUploadList') carePlanUploadList: any;
    @Input('gpUploadList') gpUploadList: any;
    @Input('otherUploadList') otherUploadList: any;

    public formControl: UntypedFormControl;

    ngOnInit(): void {


        this.formControl = this.formGroup.get('carePlanDocuments');
    }

    valueChange(event: UploadEvent) {

        var self = this;
        var uploadArray = [];

        for (let i = 0; i < event.files.length; i++) {

            let file = event.files[i];

            if (!file.validationErrors) {

                if (file != null) {

                    var fileInfo: any = {};

                    var reader = new FileReader();
                    reader.readAsArrayBuffer(file.rawFile);

                    reader.onload = function () {

                        var binary = "";
                        var bytes = new Uint8Array(<ArrayBuffer>reader.result);
                        var length = bytes.byteLength;
                        for (var i = 0; i < length; i++) {
                            binary += String.fromCharCode(bytes[i]);
                        }

                        var splitFileName = file.name.split(file.extension, 1);
                        var derivedFileNmae = !_.isNull(splitFileName) ? splitFileName[0] : file.name;
                        fileInfo['originalFileName'] = file.name;
                        fileInfo['name'] = file.name;
                        fileInfo['fileName'] = derivedFileNmae + '_' + file.uid + '_' + file.extension;
                        fileInfo['fileSize'] = file.size;
                        fileInfo['fileType'] = file.rawFile.type;
                        fileInfo['fileExtension'] = file.extension;
                        fileInfo['supportRequestDocumentTypeId'] = DocumentTypes.carePlan;
                        fileInfo['file'] = btoa(binary);
                        if (_.isNull(self.carePlanUploadList))
                            self.carePlanUploadList = [];


                        self.carePlanUploadList.push(fileInfo);

                    };


                }
            }

        }


    }


    removeEventHandler(e: RemoveEvent): void {

        if (!_.isNull(e.files)) {
            this.carePlanUploadList = _.reject(this.carePlanUploadList, function (d) {
                if (!_.isEmpty(e.files[0]['fileName'])) {
                    return d.fileName === e.files[0]['fileName'];
                }
                else {
                    return d.name === e.files[0]['name'];
                }
            });


        }
    }

}