import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { FormCategoryType } from 'src/shared/constants/constant';


@Component({
  selector: 'app-form-list-view',
  templateUrl: './form-list-view.component.html',
  styleUrls: ['./form-list-view.component.scss']
})
export class FormListViewComponent implements OnInit {

    public gridData: GridDataResult;
    public model: any[];
    public formCategoryId: number;

    public selectableSettings: SelectableSettings = {
        checkboxOnly: false,
        mode: 'single',
        drag: false
    };

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;
    dialogRef: any;

    constructor(public dialog: MatDialogRef<FormListViewComponent>, private _dataService: DataService, private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService, public _paginationService: PaginationConfigService) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
    }
    ngOnInit(): void {
        this.intializeComponents();
        this.getFormsList()
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.model, this.state);
    }

    selectItem(dataItem: any) {
        
        this.dialog.close(dataItem);
    }

    intializeComponents() {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
    }

    getFormsList() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.formBuilderController + 'GetFormListByCategoryId';
        const params: any = {
            "formCategoryId": this.formCategoryId
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {

                    if (!data.isError) {
                        this.model = data.returnObject;
                        this.gridData = process(this.model, this.state);    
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
    closeDialog() { this.dialogRef.close(); }
}
