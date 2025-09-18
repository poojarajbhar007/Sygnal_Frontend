import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CommonAuthComponent } from './common-auth.component';

describe('CommonAuthComponent', () => {
  let component: CommonAuthComponent;
  let fixture: ComponentFixture<CommonAuthComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CommonAuthComponent]
    });
    fixture = TestBed.createComponent(CommonAuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
