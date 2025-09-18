import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';

@Component({
    selector: 'agreement-form-selection-dialog',
    templateUrl: './agreeement-forms-selection-dialog.component.html',
    styleUrls: ['./agreeement-forms-selection-dialog.component.scss']
})
export class AgreementFormsSelectionDialogComponent implements OnInit {


    public gridData: GridDataResult;
    public model: any[];

    public selectableSettings: SelectableSettings = {
        checkboxOnly: false,
        mode: 'single',
        drag: false
    };

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    constructor(public dialog: MatDialogRef<AgreementFormsSelectionDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, public _paginationService: PaginationConfigService) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
    }
    ngOnInit(): void {
        this.intializeComponents();
        this.getAgreementForms()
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

    getAgreementForms() {

        //this.model = data.returnObject;
        this.gridData = process(this.model, this.state);
    }
   

}

