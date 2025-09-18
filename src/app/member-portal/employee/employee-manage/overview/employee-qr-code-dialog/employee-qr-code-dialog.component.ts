import { Component, OnInit } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { StorageUserDetailsHandlerService } from '../../../../../../shared/services/global/storageuserdetailshandler';

@Component({
    selector: 'employee-qr-code-dialog-component',
    templateUrl: './employee-qr-code-dialog.component.html',
    styleUrls: ['./employee-qr-code-dialog.component.scss']
})
export class EmployeeQrCodeDialogComponent implements OnInit {

    public currentEmployee: any;
    public employeeQrCodeForm: UntypedFormGroup;
    public myAngularxQrCode: string = null;

    constructor(public storageHandler: StorageUserDetailsHandlerService) {

    }
    ngOnInit(): void {
        this.intializeComponents();
    }

    intializeComponents() {

        var location = window.location.origin;
        this.myAngularxQrCode = location + '/public/employee/' + this.currentEmployee.uniqueUserId + '/' + this.storageHandler.getLoggedInCompanyUniqueCode();
    }

    printQrCode() {

        var dataUrl = document.querySelectorAll('canvas')[0].toDataURL();

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'Qrcode_' + this.currentEmployee.id;
        link.click();
    }

}

