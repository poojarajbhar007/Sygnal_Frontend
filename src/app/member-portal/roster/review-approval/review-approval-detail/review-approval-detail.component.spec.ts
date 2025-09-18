import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReviewApprovalDetailComponent } from './review-approval-detail.component';

describe('ReviewApprovalDetailComponent', () => {
  let component: ReviewApprovalDetailComponent;
  let fixture: ComponentFixture<ReviewApprovalDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReviewApprovalDetailComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ReviewApprovalDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
