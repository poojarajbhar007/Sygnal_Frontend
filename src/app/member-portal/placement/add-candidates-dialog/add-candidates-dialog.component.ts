import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { Candidate } from '../model/candidates';
import * as _ from 'underscore';

@Component({
  selector: 'app-add-candidates-dialog',
  templateUrl: './add-candidates-dialog.component.html',
  styleUrls: ['./add-candidates-dialog.component.scss']
})
export class AddCandidatesDialogComponent implements OnInit {

    public gridData: GridDataResult;
    public model: Candidate[];
    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;
    public returnCandidatesList: Array<Candidate> = [];

    public candidatesList: Candidate[];

    constructor(public dialog: MatDialogRef<AddCandidatesDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public _paginationService: PaginationConfigService
        , private configs: Configuration) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.model = data.candidatesData;
    }

    ngOnInit(): void {
        this.loadEmpList();
    }

    loadEmpList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController + 'GetAllCandidates';

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.candidatesList = data.returnObject;
                            this.removeExsistsEmployees();
                            this.gridData = process(this.candidatesList, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    removeExsistsEmployees() {
        if (this.model !== null && this.model != undefined && this.model.length > 0) {
            for (var m of this.model) {
                this.removeElementFromArray(m);
            }
        }
    }

    removeElementFromArray(element: Candidate) {
        this.candidatesList.forEach((value, index) => {
            if (value.employeeId == element.employeeId) this.candidatesList.splice(index, 1);
        });
    }

    selectItem(dataItem: any) {
        this.dialog.close(dataItem);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.candidatesList, this.state);
    }

    close() {
        this.dialog.close();
    }

    save() {
        if (this.candidatesList !== null && this.candidatesList !== undefined && this.candidatesList.length > 0) {
            this.returnCandidatesList = this.candidatesList.filter(x => x.isSelectedCandidate == true);
            this.dialog.close(this.returnCandidatesList);
        }
        else {
            this.dialog.close();
        }
    }

    selectAllFields(data: any) {
        this.candidatesList.map(a => {
            a.isSelectedCandidate = data.target.checked;            
        });
    }

    selectItems(data: any, dataItem: any) {
        dataItem.isSelectedCandidate = data.target.checked;
    }
}
