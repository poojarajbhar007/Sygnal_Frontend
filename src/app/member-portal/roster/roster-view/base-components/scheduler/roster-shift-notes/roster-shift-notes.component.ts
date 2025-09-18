import { Component, OnInit } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
    selector: 'app-roster-shift-notes',
    templateUrl: './roster-shift-notes.component.html',
    styleUrls: ['./roster-shift-notes.component.scss']
})
export class RosterShiftNotesComponent implements OnInit {

    public isShiftNoteForm: boolean = false;
    public clientNotesCategories: any[] = [];
    private languageFileObject: any;

    constructor(
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
    ) { 
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit(): void {
        this.getClientNotesCategories();
    }

    showShiftNoteForm() {
        this.isShiftNoteForm = true;
    }

    getClientNotesCategories() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController + this.configService.getClientNotesCategories;

        this._dataService.getAllByGet<any>(actionUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                this.clientNotesCategories = data.returnObject;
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

    fileSelectionChanged(id, event) {
        const files: FileList = event.target.files;
        if (files.length > 0) {
            if (files[0].size / 1024 / 1024 < 5) {
                this.readFile(files[0], id);
            } else {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.MaximumUploadFileSizeValidationMessage);
            }
        }
    }

    readFile(file, id) {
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
                fileType: file.type,
                isDeleted: false
            };
            if (id == 0) {
                if (this.fileDetail.filter(d => d.isDeleted == false).length < 3) {
                    this.fileDetail.push(fileDetail);
                }
                else {
                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                }
            }
            else {
                this.clientNotes.forEach(function (item) {
                    if (item.id == id) {
                        if (item.fileDetails.filter(d => d.isDeleted == false).length < 3) {
                            item.fileDetails?.push(fileDetail);
                        }
                        else {
                            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                        }
                    }
                    else {
                        item.childNotes?.forEach(function (childitem) {
                            if (childitem.id == id) {
                                if (childitem.fileDetails.filter(d => d.isDeleted == false).length < 3) {
                                    childitem.fileDetails?.push(fileDetail);
                                }
                                else {
                                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                                }
                            }
                        })
                    }
            });
            }
        }.bind(this);

    }

    addComment(parentNoteId: number) {

    }

}
