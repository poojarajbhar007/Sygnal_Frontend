import { Component, ElementRef, EventEmitter, OnInit, ViewChild } from '@angular/core';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { DataService } from '../../../../shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { UntypedFormGroup, UntypedFormControl, Validators } from "@angular/forms";
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-agecare-upload-file-dialog',
  templateUrl: './agecare-upload-file-dialog.component.html',
  styleUrls: ['./agecare-upload-file-dialog.component.scss']
})
export class AgecareUploadFileDialogComponent implements OnInit {
  onAdd = new EventEmitter();
  private languageFileObject: any;
  public fileUloadHeader: UntypedFormGroup;

  public files: FileList;
  @ViewChild('fileInput') fileInput: ElementRef;

  constructor(private notificationService: NotificationHandlerService,
    private configService: Configuration,
    private blockUIService: UILoaderService,
    private formsHandler: FormHandlerService,
    private _dataService: DataService,
    public dialog: MatDialogRef<AgecareUploadFileDialogComponent>) {
    this.languageFileObject = this.configService.languageFileObject;
  }

  ngOnInit(): void {
    this.fileUloadHeader = new UntypedFormGroup({
      periodFinance: new UntypedFormControl('', [Validators.required])
    });
  }

    uploadTemplateFile(event) {

    this.files = event.target.files;
    // Clear the input 
    //  event.target.value = null;
  }

  submit() {
    if (!this.fileUloadHeader.valid) {
      this.formsHandler.formValidation(this.fileUloadHeader);

      return;
    }

    if (this.files.length > 0)
      this.readFile(this.files[0]);
    
  }

  readFile(file) {

    if (!file.name.endsWith('.csv')) {
      this.notificationService.error(this.languageFileObject.default.App.Dashboard.AgeCareFinance.InvalidFile);
      return;
    }

    if (file.size > 10000000) {
      this.notificationService.error(this.languageFileObject.default.App.Dashboard.AgeCareFinance.FileSizEexceed);
      return;
    }

    this.blockUIService.startBlockUILoader();

    var fileData = new Blob([file]);

    var reader = new FileReader();
    reader.readAsArrayBuffer(fileData);
    reader.onload = function () {
      var binary = "";
      var bytes = new Uint8Array(<ArrayBuffer>reader.result);
      var length = bytes.byteLength;
      for (var i = 0; i < length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      this.initializeUpload(file, btoa(binary));
    }.bind(this);
  }

  initializeUpload(file: File, fileBytes: string) {

    const actionUrl = this.configService.ageCareFinanceController + 'GetUploadTemplate';
    const params: any = {
      periodFinance: this.fileUloadHeader.get('periodFinance').value,
      fileDetail: {
        file: fileBytes,
        originalFileName: file.name,
        fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
        fileSize: file.size,
        fileName: "AgeCareFinaceTemplate" + Date.now().toString() + ".csv",
        fileType: file.type
      }
    };

    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.notificationService.sucess(null);
            this.resetForm();
            this.dialog.close({ event: 'Cancel' });
          }
          else {
            this.notificationService.errorMultiple(data.messages);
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

  resetForm() {
    this.fileUloadHeader.get('periodFinance').patchValue('');
    // Clear the input
    this.files = undefined;
    this.fileInput.nativeElement.value = '';
  }

}
