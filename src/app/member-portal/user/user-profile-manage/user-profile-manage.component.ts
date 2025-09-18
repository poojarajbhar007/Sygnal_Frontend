import { Component, OnInit, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { EmployeeAddressPopupComponent } from '../../employee/create-employee/employee-address-popup/employee-address-popup.component';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { ImageUploadRestrictions } from 'src/shared/constants/constant';

@Component({
  selector: 'app-user-profile-manage',
  templateUrl: './user-profile-manage.component.html',
  styleUrls: ['./user-profile-manage.component.scss']
})
export class UserProfileManageComponent implements OnInit {

  public userInfoForm: UntypedFormGroup;
  public uniqueUserId;
  public localUserObjId = 0;
  public currentUserData;
  public roleList;
  public subsidiaryList;
  imageRestrictions: string = ImageUploadRestrictions;
  public imageUrl = "../../../../assets/images/user-profile-pic.png";
  private languageFileObject: any;

  constructor(
    public dialogRef: MatDialogRef<UserProfileManageComponent>, public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any, private blockUIService: UILoaderService, private storageService: StorageHandlerService,
    private configs: Configuration, private dataService: DataService, public notificationService: NotificationHandlerService) {
    this.uniqueUserId = this.data.userId;
    this.languageFileObject = this.configs.languageFileObject;
  }

  ngOnInit(): void {
    if (this.uniqueUserId) {
      this.getUserDetails();
    }
    this.initializeFormComponents();
    this.roleList = this.data.roleList;
    this.subsidiaryList = this.data.subsidiaryList;
    this.loadGoogleAPIScript();
  }

  public initializeFormComponents() {
    this.userInfoForm = new UntypedFormGroup({
      firstName: new UntypedFormControl(null),
      lastName: new UntypedFormControl(null),
      email: new UntypedFormControl({ value: null, disabled: true }),
      phoneNumber: new UntypedFormControl(null),
      address: new UntypedFormControl({ value: null, disabled: true }),
      assignedRole: new UntypedFormControl(null),
      isActive: new UntypedFormControl(false),
      fileDetails: new UntypedFormControl(null),
      logoUrl: new UntypedFormControl(null)
    })
  }

  public getUserDetails() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.userController + 'FindLocalUserByUniqueId';
    var params: any = {
      UniqueId: this.uniqueUserId
    };

    this.dataService.getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            if (!_.isEmpty(data.returnObject)) {
              this.currentUserData = data.returnObject;
              this.localUserObjId = data.returnObject.id;
              this.imageUrl = data.returnObject.logoURL;
              this.bindSavedValues(data.returnObject)
            }
          }
          this.blockUIService.stopBlockUILoader();
        }
      },
        error => () => {
          console.log('error');
          this.notificationService.error(null);
        });
  }

  public bindSavedValues(data) {
    this.userInfoForm.patchValue({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phoneNumber: data.phoneNumber,
      address: data.locationAddress,
      isActive: data.isActive,
    })
    let selectedRole = [];
    data.assingedRoles.forEach(element => {
      let role = this.roleList.find(val => Number(val.value) === element);
      if (role) {
        selectedRole.push(role)
      }
    });
    this.userInfoForm.controls.assignedRole.patchValue(selectedRole);
    this.userInfoForm.controls.logoUrl.patchValue(this.imageUrl);
    this.userInfoForm.controls.isActive.disable();
    this.userInfoForm.controls.assignedRole.disable();
  }

  loadGoogleAPIScript() {
    const script = document.createElement('script')
    script.src = this.configs.googleBaseAPI + this.storageService.getLocalStorage('googleAPIKey') + '&libraries=places&language=en'
    document.head.append(script);
  }

  prepDataToSave() {
    let selectedRole = [];
    var saveDataObj = {};
    saveDataObj = this.userInfoForm.getRawValue();
    saveDataObj['assignedSubsidiaries'] = this.currentUserData.assignedSubsidiaries;
    this.userInfoForm.controls.assignedRole.value.forEach((item) => {
      selectedRole.push(Number(item.value))
    });
    saveDataObj['assingedRoles'] = selectedRole;
    if (this.localUserObjId > 0) {
      saveDataObj['id'] = this.localUserObjId
    }
    return saveDataObj;
  }

  public clearForms() {
    this.dialogRef.close();
  }

  public submit() {
    if (this.userInfoForm.valid) {
      this.blockUIService.startBlockUILoader();
      var dataToSave = this.prepDataToSave();

      const url = this.configs.userController + 'SaveLocalUser';

      this.dataService.add<any>(url, dataToSave)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.notificationService.sucess();
              this.dialogRef.close(true);

              //create success
              this.localUserObjId = data.returnObject.id;

            }
            else {
              this.notificationService.error(data.messages[0].description);
            }
          }
        },
          error => () => {
            console.log('error');
            this.notificationService.error(null);
          });
    }

  }

  public toggleAddressForm() {
    const dialogRef = this.dialog.open(EmployeeAddressPopupComponent, {
      data: 'User-Profile',
      width: "48%",
      height: "100%",
      panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
      position: { right: "0", top: "0" },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result && result.title == "User-Profile") {
        this.userInfoForm.controls.address.setValue(result.data);
      }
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

    var fileTypeArray = this.imageRestrictions.split(',').map(function (item) {
      return item.trim();
    });

    if (!fileTypeArray.some(x => file.name.includes(x))) {
      this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.InvalidUpload);
      return;
    }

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
      this.userInfoForm.controls.fileDetails.setValue(fileDetail);

    }.bind(this);
  }

}
