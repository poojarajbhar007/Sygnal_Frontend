import { Component, Inject, OnInit, ViewChild } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import * as _ from 'underscore';
import { UntypedFormGroup, Validators, UntypedFormBuilder } from "@angular/forms";
import { delay, finalize, map, switchMap, tap } from 'rxjs/operators';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { MultiSelectComponent } from "@progress/kendo-angular-dropdowns";
import { from } from "rxjs";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";

@Component({
    selector: 'custom-levels-create',
    templateUrl: './custom-levels-create.component.html'
})

export class CustomLevelsCreateComponent implements OnInit {

    public customLevelForm: UntypedFormGroup;
    public customLevelId: number;
    public formHeading: string;
    public roles: any[];
    public isViewMode: boolean = false;
    private languageFile: any;
    public filteredRolesList = [];
    @ViewChild('multiselect') public multiselect: MultiSelectComponent;
    public rolesPlaceholder = '----- Select Roles -----';
   
    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService,
        private router: Router,
        private formHandlerService: FormHandlerService, private fb: UntypedFormBuilder, 
        private _dialogRef: MatDialogRef<CustomLevelsCreateComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.data.id ? this.customLevelId = this.data.id : null;
        this.formHeading = this.customLevelId ? this.languageFile.default.App.Dashboard.Settings.CustomLevels.ViewCustomLevelTitle : this.languageFile.default.App.Dashboard.Settings.CustomLevels.CreateCustomLevelTitle;

        this.customLevelForm = this.fb.group({
            name: ['', Validators.required],
            customLevelRoles: ['', Validators.required]
        });

        if (this.customLevelId) {
            this.isViewMode = true;
            this.changeFormEnableStatus();
        }

        this.loadCustomLevelDetails();
    }

    loadCustomLevelDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.customLevelsController + "GetCustomLevelById";

        var params: any = { customLevelId: this.customLevelId == null ? 0 : this.customLevelId };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.roles = response.roles;
                            this.bindInitialData(response);
                        }
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    ngAfterViewInit() {
        const contains = value => s => s.roleName.toLowerCase().indexOf(value?.toLowerCase()) !== -1;
        this.multiselect.filterChange.bind(
            switchMap(value => from([this.roles]).pipe(
                tap(() => this.multiselect.loading = true),
                delay(1000),
                map((data: any) => data.filter(contains(value)))
            ))
        )
        .subscribe(x => {
            this.multiselect.loading = false;
        });
    }

    public isItemSelected(itemValue: string, controlName: string): boolean {
        if (this.customLevelForm.get(controlName).value)
            return this.customLevelForm.get(controlName).value?.some(item => item.roleId === itemValue);
        else
            return null;
    }

    bindInitialData(data: any) {
        if (data.customLevelDetails) {
            
        this.customLevelForm.patchValue(data.customLevelDetails);
        }
    }

    changeFormEnableStatus() {
        if (this.isViewMode) {
            this.customLevelForm.disable();
            this.formHeading = this.languageFile.default.App.Dashboard.Settings.CustomLevels.ViewCustomLevelTitle;
        }
        else {
            this.formHeading = this.languageFile.default.App.Dashboard.Settings.CustomLevels.EditCustomLevelTitle;
            this.customLevelForm.enable();
        }
    }

    bindDataToBeSaved() {
        var formData = this.customLevelForm.getRawValue();
        formData['id'] = this.customLevelId;
        return formData;
    }

    saveCustomLevelDetails() {

        this.formHandlerService.formValidation(this.customLevelForm);

        if (!this.customLevelForm.invalid) {

            this.blockUIService.startBlockUILoader();
            const url = this.configs.customLevelsController + "SaveCustomLevelDetails";

            const dataToBeSaved = this.bindDataToBeSaved();

            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {                                                      
                            if (!this.customLevelId) {
                                this.notificationService.sucess();
                                this.customLevelId = data.returnObject.id;
                            }
                            else{
                                this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});                                
                            }
                            this._dialogRef.close(true);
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

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/settings/custom-levels/manage', { id: this.customLevelId, }]);
        else
            this.router.navigate(['./dashboard/settings/custom-levels']);
    }
    
    omit_special_char(event) {
        return ((event.charCode > 64 && event.charCode < 91) || (event.charCode > 96 && event.charCode < 123) || event.charCode == 8 || event.charCode == 32 || (event.charCode >= 48 && event.charCode <= 57));
    }
}