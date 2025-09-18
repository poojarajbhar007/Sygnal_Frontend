import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { AddressSearchDialogComponent } from 'src/app/member-portal/components/11-address/address-search-dialog/address-search-dialog.component';
import { ImageUploadRestrictions } from 'src/shared/constants/constant';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-edit-employee',
  templateUrl: './edit-employee.component.html',
  styleUrls: ['./edit-employee.component.scss']
})
export class EditEmployeeComponent implements OnInit {
  id: any;
  notificationService: any;
  public imageUrl: string = "./../../../../assets/images/add_image.svg";
  public imageRestrictions: string = ImageUploadRestrictions;
  confirmationDialog: any;
  employeeOverviewForm: any;
  constructor(private dialog: MatDialog, private route: ActivatedRoute, private router: Router, private formBuilder: UntypedFormBuilder,
    private storageUser: StorageUserDetailsHandlerService, private blockUIService: UILoaderService,
    private configs: Configuration, private _dialogRef: MatDialogRef<EditEmployeeComponent>) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData() {
   
}
  bindFormData(returnObject: any) {
    throw new Error('Method not implemented.');
  }

openDialogSearchAddress(){
  const dialogRef = this.dialog.open(AddressSearchDialogComponent, {
    data: {
      title: "Address Search",
    },
    width: "48%",
    height: "100%",
    panelClass: 'custom-dialog-wrapper',
    position: { right: "0", top: "0" },
  });
}

uploadFile(event) {

  const files: FileList = event.target.files;

  if (files.length > 0)
      this.readFile(files[0]);

  // Clear the input
  event.target.value = null;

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

  }.bind(this);
}
}
