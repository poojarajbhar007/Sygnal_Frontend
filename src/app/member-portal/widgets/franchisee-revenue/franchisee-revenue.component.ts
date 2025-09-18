import {
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges
} from "@angular/core";
import { groupBy, GroupResult } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import { DataService } from "src/shared/services/global/data.service";
import { Configuration } from "src/shared/utilities/configuration";
import * as _ from "underscore";
import { DashboardTypeEnum } from '../../landing/DashboardType/data/dashboard-type-enum';
import { FranchiseeRevenueModel } from "./models/franchisee-revenue.model";
import moment from "moment";

@Component({
  selector: "app-franchisee-revenue",
  templateUrl: "./franchisee-revenue.component.html",
  styleUrls: ["./franchisee-revenue.component.scss"],
})
export class FranchiseeRevenueComponent implements OnInit, OnChanges {
  //Formatters
  public readonly currencyFormatter = new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
  });
  private readonly dateTimeFormatter = new Intl.DateTimeFormat("au", {
    month: "short",
  });

  //constant variabled
  private readonly approvalStatusCol = "approvalStatus";
  private readonly approved = "Approved";
  private readonly unApproved = "UnApproved";
  private readonly monthsTranslation =
    "App.Dashboard.Widgets.FranchiseeRevenue.Months";
  private readonly daysTranslation =
    "App.Dashboard.Widgets.FranchiseeRevenue.Days";
  private readonly revenueBoth =
    "App.Dashboard.Widgets.FranchiseeRevenue.RevenueBoth";
  private readonly revenueApproved =
    "App.Dashboard.Widgets.FranchiseeRevenue.RevenueApproved";
  private readonly revenueUnApproved =
    "App.Dashboard.Widgets.FranchiseeRevenue.RevenueUnApproved";

  private controller = '';

  private readonly chartDefaultV4Colors: Map<string, string> = new Map([
    [this.approved, "#0B8517"],
    [this.unApproved, "#FF0000"],
  ]);
  private readonly defaultStatusOrder = [this.approved, this.unApproved];
  public monthList: string[] = [
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
  ];
  public monthNames: string[] = [];
  public readonly YTD = "YTD";
  public readonly MTD = "MTD";
  public yearList = [];

  //Input variables
  @Input() subsidiary = 0;
  @Input() dashboardTypeEnum: DashboardTypeEnum;

  public dates = [];
  public categories = [];
  public graphColors: string[] = [];
  public rawData: any = {};
  public revenueStatus = [this.approved, this.unApproved];
  public series: any[] = [];

  public timeDuration = this.YTD;
  public xAxisLabel = this.monthsTranslation;
  public yAxisLabel = this.revenueBoth;
  public readonly currentMonth = this.dateTimeFormatter.format(new Date());
  public defaultYear: string = moment(new Date()).utcOffset(0, true).format();
  public currentYear = (moment().year()).toString();
  public currentMonthLabel: string = "(" + moment().format('MMMM-YYYY') + ")";

  public isLoading: boolean;
  public showOverlay = true;

  constructor(
    private _dataService: DataService,
    private configs: Configuration
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (!!changes && !!changes.subsidiary && !changes.subsidiary.firstChange) {
      var currentMonth = new Date().getMonth();
      var year = new Date().getFullYear();
      if (currentMonth >= 0 && currentMonth <= 5) {
        this.currentYear = (moment().subtract(1, 'years').year()).toString();
        this.defaultYear = moment().utc().year(year).startOf('month').toISOString();
      }
      else if (currentMonth >= 5 && currentMonth <= 11) {
        this.currentYear = (moment().year()).toString();
        this.defaultYear = moment().utc().year(year).add(1, 'days').startOf('month').toISOString();
      }
      this.loadDetails();
    }
  }

  ngOnInit(): void {
    var currentMonth = new Date().getMonth();
    var currentYear = new Date().getFullYear();
    if (currentMonth >= 0 && currentMonth <= 5) {
      this.currentYear = (moment().subtract(1, 'years').year()).toString();
      this.createFinancialYearList((moment().subtract(3, 'year').year()).toString(), (moment().year()).toString());
    }
    else if (currentMonth >= 5 && currentMonth <= 11) {
      this.createFinancialYearList((moment().subtract(2, 'year').year()).toString(), (moment().add(1, 'year').year()).toString());
    }
    this.defaultYear = moment().utc().year(currentYear).startOf('month').toISOString();
    this.controller = this.getControllers();
    this.getCategories();
    this.calculateFinancialYear();
  }

  ngAfterViewInit(): void {
    if (this.showOverlay) {
      const chartEl = document.querySelector('.k-chart');
      if (chartEl) {
        const observer = new MutationObserver((mutations) => {
          const overlay = chartEl.querySelector('.k-chart-overlay') as HTMLElement;
          if (overlay) {
            overlay.setAttribute('style', 'display: none !important');
            observer.disconnect();
          }
        });

        observer.observe(chartEl, {
          childList: true,
          subtree: true
        });
      }
    }
  }

  loadDetails() {
    this.showOverlay = false;
    if (!!this.controller && this.controller.length > 0 &&
      (this.subsidiary > 0 || this.dashboardTypeEnum == DashboardTypeEnum.Executive)) {
      this.isLoading = true;
      var url = this.controller + "GetFranchiseeRevenue/";
      if (this.dashboardTypeEnum == DashboardTypeEnum.Franchisee) {
        url += this.subsidiary;
      }
      
      var params: any = {
        currentTime: this.defaultYear
      };
      this._dataService
        .getAllByGet<any>(url, params)
        .pipe(finalize(() => this.isLoading = false))
        .subscribe(
          (data) => {
            if (data != null) {
              if (!data.isError) {
                this.rawData = data.returnObject;
                this.getCategories();
                this.rawData.ytdRevenues.forEach((val,i) => val.datePart = val.datePart + ' - ' + val.year);
                this.reStructureData();
              }
            }
          },
          (error) => () => {
            console.error("error");
          }
        );
    }
  }

  calculateFinancialYear() {
    // Get the current date
    const currentDate = moment();
    // Extract the current month (1-based index, January is 1, February is 2, etc.)
    const currentMonth = currentDate.month() + 1; // month() returns 0-based index

    let startYear: number;

    if (currentMonth < 7) { // Before July (i.e., January to June)
      startYear = currentDate.year() - 1;
    } else { // July or later (i.e., July to December)
      startYear = currentDate.year();
    }

    this.currentYear = startYear.toString();
  }

  createFinancialYearList(start, end) {
    let min = moment(start);
    for(var i = 0; i < moment([end]).diff(moment([start]), 'years'); i++) {
      const nextYear = moment(min).add(1, 'year');
      this.yearList.push({
        label: min.year().toString() + '/' + nextYear.year().toString(),
        value: min.year().toString()
      });
      min = nextYear;
    }
  }

  onRevenueStatusChange(val) {
    this.revenueStatus = val;
    if (this.revenueStatus.length == 2) {
      this.yAxisLabel = this.revenueBoth;
    } else if (!!this.revenueStatus && this.revenueStatus.length == 0) {
      this.yAxisLabel = "";
    } else {
      this.yAxisLabel =
        this.revenueStatus[0] == this.approved
          ? this.revenueApproved
          : this.revenueUnApproved;
    }
    this.reStructureData();
  }

  onTimeFreqChange(val) {
    this.timeDuration = val;
    this.xAxisLabel =
      this.timeDuration == this.YTD
        ? this.monthsTranslation
        : this.daysTranslation;
    if (val === "YTD") {
      var currentMonth = new Date().getMonth();
      var year = new Date().getFullYear();
      if (currentMonth >= 0 && currentMonth <= 5) {
        this.currentYear = (moment().subtract(1, 'years').year()).toString();
      }
      else if (currentMonth >= 5 && currentMonth <= 11) {
        this.currentYear = (moment().year()).toString();
      }
      this.defaultYear = moment().utc().year(year).startOf('month').toISOString();
    }
    else if (val === "MTD") {
      this.defaultYear = moment(new Date()).utcOffset(0, true).format();
      this.currentYear = moment(this.defaultYear).year().toString();
    }
    this.currentMonthLabel = "(" + moment(this.defaultYear).format('MMMM-YYYY') + ")";
    this.loadDetails();
    this.getCategories();
    this.reStructureData();
  }

  onYearFreqChange(val) {
    this.currentYear = val;
    var currentMonth = new Date().getMonth();
    if (currentMonth >= 0 && currentMonth <= 5) {
      this.defaultYear = moment().utc().year(val).add(1, 'years').startOf('month').toISOString();
    }
    else if (currentMonth >= 5 && currentMonth <= 11) {
      this.defaultYear = moment().utc().year(val).startOf('month').toISOString();
    }
    this.loadDetails();
    this.currentMonthLabel = "(" + moment(this.defaultYear).format('MMMM-YYYY') + ")";
  }

  navigateToLink() {
    this.loadDetails();
  }

  private getCategories() {
    this.categories = [];
    switch (this.timeDuration) {
      case this.YTD:
        this.categories = this.getMonthXAxis();
        break;
      case this.MTD:
        this.categories = this.getDatesXAxis();
        break;
      default:
        this.categories = this.getMonthXAxis();
        break;
    }
  }

  private getControllers(): string {
    switch (this.dashboardTypeEnum) {
      case DashboardTypeEnum.Franchisee:
        return this.configs.franchiseeDashboardController;
      case DashboardTypeEnum.Executive:
        return this.configs.executiveDashboardController;
      default:
        return "";
    }
  }

  private getDatesXAxis() {
    if (this.dates == null || this.dates.length === 0) {
      const date = new Date();
      const lastDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      this.dates = Array(lastDate.getDate())
        .fill(1)
        .map((element, index) => `${index + 1}`.padStart(2, "0"));
    }
    return this.dates;
  }

  private getMonthXAxis() {
    if(this.timeDuration == 'YTD')
      this.monthNames = this.monthList.map((val, i) => val + ' - ' + (i < 6 ? this.currentYear : (Number(this.currentYear) + 1).toString()));
    return this.monthNames;
  }

  private processData(filteredData: any[]) {
    const orderedResult = this.populateForEmptyData(filteredData).sort(
      (a, b) => {
        return this.categories.indexOf(a.datePart) >=
          this.categories.indexOf(b.datePart)
          ? 1
          : -1;
      }
    );
    return orderedResult;
  }

  public getColor(status: string): string {
    return this.chartDefaultV4Colors.get(status);
  }

  private reStructureData() {
    const filteredData = (this.timeDuration === this.YTD ?
      this.rawData.ytdRevenues : this.rawData.mtdRevenues).filter(
        (rev) => this.revenueStatus.indexOf(rev.approvalStatus) >= 0);
    const unOrderedseries = groupBy(this.processData(filteredData), [
      { field: this.approvalStatusCol },
    ]) as GroupResult[];

    const overlayElement = document.querySelector('.k-chart-overlay') as HTMLElement;
    if (!filteredData || filteredData.length === 0) {
      this.series = [];
      if (overlayElement) {
        overlayElement.setAttribute('style', 'display: block !important');
      }
      return;
    }
    if (overlayElement) {
      overlayElement.setAttribute('style', 'display: none !important');
    }
    this.series = unOrderedseries.sort((a, b) => {
      return this.defaultStatusOrder.indexOf(a.value) >=
        this.defaultStatusOrder.indexOf(b.value)
        ? 1
        : -1;
    });
  }

  private populateForEmptyData(
    data: FranchiseeRevenueModel[]
  ): FranchiseeRevenueModel[] {
    if (data != null && data.length > 0) {
      this.revenueStatus.forEach((status) => {
        const availableCategories = data
          .filter((elem) => elem.approvalStatus === status)
          .map((elem) => elem.datePart);
        const missingCategories = this.categories.filter(
          (elem) => availableCategories.indexOf(elem) < 0
        );
        missingCategories.forEach((elem) => {
          data.push({
            approvalStatus: status,
            datePart: elem,
            revenueTotal: 0,
          });
        });
      });
    }
    return data;
  }
}
