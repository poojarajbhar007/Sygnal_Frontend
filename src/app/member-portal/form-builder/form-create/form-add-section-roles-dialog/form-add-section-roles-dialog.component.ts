import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormHeaderSectionRoles } from '../../../components/models/form-header-section-roles';

@Component({
  selector: 'app-form-add-section-roles-dialog',
  templateUrl: './form-add-section-roles-dialog.component.html',
  styleUrls: ['./form-add-section-roles-dialog.component.scss']
})
export class FormAddSectionRolesDialogComponent implements OnInit {

    public formConfigRoles: any[] = [];
    public formHeaderSectionRolesDialogData: any[] = [];
    public selectedRolesList: Array<FormHeaderSectionRoles> = [];
    public formConfigRolesList: Array<FormHeaderSectionRoles> = [];
    public roleId: number[] = [];
    public formHeaderSectionRoles: Array<FormHeaderSectionRoles> = [];
    public value: any[] = [];
    

    constructor(public dialog: MatDialogRef<FormAddSectionRolesDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any)
    {
        this.formHeaderSectionRolesDialogData = data.formHeaderSectionRolesDialogData;
        this.formConfigRoles = data.formConfigRoles;
    }

    ngOnInit(): void {
        this.bindFormConfigRolesList();
        if (this.formHeaderSectionRolesDialogData != null && this.formHeaderSectionRolesDialogData != undefined) {
            this.selectedRolesList = this.formHeaderSectionRolesDialogData;
        }
    }

    public isItemSelected(roleId: number): boolean {
        return this.selectedRolesList.some(item => item.roleId === roleId);
    }

    save() {        
        this.dialog.close(this.selectedRolesList);
    }

    bindFormConfigRolesList() {
        const crntData = this;
        if (this.formConfigRoles != null && this.formConfigRoles != undefined) {
            this.formConfigRoles.forEach(function (arrayItem) {
                let obj = new FormHeaderSectionRoles();
                obj.roleId = +arrayItem.value;
                obj.roleName = arrayItem.name;
                crntData.formConfigRolesList.push(obj);
            });   
        }       
    }
}
