import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import * as _ from 'underscore';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableMode, SelectableSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';

@Component({
    selector: 'primary-form-add-dialog',
    templateUrl: './primary-form-add-dialog.component.html'
})

export class PrimaryFormAddDialogComponent implements OnInit {

    public primaryFormList: any[] = [];
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    private primaryFormId: number = 0;
    public selectableSettings: SelectableSettings;
    public checkboxOnly = false;
    public mode: SelectableMode = 'single';
    public drag = false;
    public mySelection: number[] = [2, 4];

    constructor(private route: ActivatedRoute, private blockUIService: UILoaderService, private router: Router, private formHandlerService: FormHandlerService,
        public dialogRef: MatDialogRef<PrimaryFormAddDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private paginationService: PaginationConfigService,
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.setSelectableSettings();
    }

    ngOnInit(): void {

        this.loadPrimaryFormList();
    }

    public setSelectableSettings(): void {
        if (this.checkboxOnly || this.mode === 'single') {
            this.drag = false;
        }

        this.selectableSettings = {
            checkboxOnly: this.checkboxOnly,
            mode: this.mode,
            drag: this.drag
        };
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.primaryFormList, this.state);
    }

    loadPrimaryFormList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.incidentsController + "GetPrimaryForms";

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.primaryFormList = data.returnObject;
                            this.gridData = process(this.primaryFormList, this.state);
                        }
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

    selectPrimaryForm(formId: any) {
        if (formId && formId.length > 0) {
            this.primaryFormId = formId[0];
        }
        else
            this.primaryFormId = 0;
    }

    navigateToIncidentCreate() {
        if (this.primaryFormId != 0) {
            this.router.navigate(['./dashboard/incidents/add', { formId: this.primaryFormId }]);
            this.dialogRef.close();
        }
        else
            this.notificationService.error("Please select a Primary Form");
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}