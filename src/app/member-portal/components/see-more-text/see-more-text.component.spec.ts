import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SeeMoreTextComponent } from './see-more-text.component';

describe('SeeMoreTextComponent', () => {
  let component: SeeMoreTextComponent;
  let fixture: ComponentFixture<SeeMoreTextComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SeeMoreTextComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SeeMoreTextComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
